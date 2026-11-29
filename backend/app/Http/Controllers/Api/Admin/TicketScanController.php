<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Reservation;
use App\Models\Ticket;
use App\Models\Trip;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TicketScanController extends Controller
{
    // Verification sans modifier le billet
    public function verify(Request $request)
    {
        $data = $request->validate([
            'qr_token' => [
                'required',
                'string',
                'regex:/\A[a-f0-9]{64}\z/',
            ],
        ]);

        $ticket = $this->findTicket($data['qr_token']);
        $reservation = $ticket->reservation;

        $trip = $reservation
            ? Trip::find($reservation->trip_id)
            : null;

        $paid = $reservation
            ? Payment::where('reservation_id', $reservation->id)
                ->where('status', 'paid')
                ->exists()
            : false;

        $valid =
            $ticket->status === 'valid' &&
            $reservation?->status === 'confirmed' &&
            $paid &&
            $trip &&
            in_array(
                $trip->status,
                ['scheduled', 'boarding', 'in_progress'],
                true
            );

        $canScan = $valid
            && in_array(
                $trip->status,
                ['boarding', 'in_progress'],
                true
            )
            && $this->boardingWindowOpen($reservation, $trip);

        return response()->json([
            'valid' => (bool) $valid,
            'can_scan' => (bool) $canScan,
            'ticket_status' => $ticket->status,
            'ticket_number' => $ticket->ticket_number,
            'reservation_reference' => $reservation?->reference,
            'passenger_name' => $reservation?->passenger_name,
            'trip_id' => $trip?->id,
            'trip_status' => $trip?->status,
            'scanned_at' => $ticket->scanned_at,
        ]);
    }

    // Scanner et marquer le billet comme utilise
    public function scan(Request $request)
    {
        $data = $request->validate([
            'qr_token' => [
                'required',
                'string',
                'regex:/\A[a-f0-9]{64}\z/',
            ],
        ]);

        $token = $data['qr_token'];
        $found = $this->findTicket($token);

        $seatId = $found->reservation?->bus_seat_id;

        abort_unless($seatId, 404);

        return DB::transaction(function () use (
            $found,
            $seatId,
            $token,
            $request
        ) {
            // Meme ordre de verrouillage que les reservations
            $seat = DB::table('bus_seats')
                ->where('id', $seatId)
                ->lockForUpdate()
                ->first();

            abort_unless($seat, 404);

            $reservation = Reservation::query()
                ->whereKey($found->reservation_id)
                ->lockForUpdate()
                ->firstOrFail();

            $ticket = Ticket::query()
                ->whereKey($found->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Reverification du token apres verrouillage
            $expected = hash_hmac(
                'sha256',
                $ticket->ticket_number,
                (string) config('app.key')
            );

            abort_unless(
                hash_equals($expected, $token) &&
                hash_equals(
                    $ticket->qr_token_hash,
                    hash('sha256', $token)
                ),
                404
            );

            // Billet deja utilise ou annule
            if ($ticket->status !== 'valid') {
                throw ValidationException::withMessages([
                    'ticket' => $ticket->status === 'used'
                        ? 'Ce billet a deja ete scanne.'
                        : 'Ce billet est annule ou invalide.',
                ]);
            }

            // Reservation toujours confirmee
            if ($reservation->status !== 'confirmed') {
                throw ValidationException::withMessages([
                    'reservation' => 'Reservation non confirmee.',
                ]);
            }

            // Paiement toujours valide
            $paid = Payment::query()
                ->where('reservation_id', $reservation->id)
                ->where('status', 'paid')
                ->exists();

            if (!$paid) {
                throw ValidationException::withMessages([
                    'payment' => 'Paiement non valide.',
                ]);
            }

            // Embarquement autorise
            $trip = Trip::findOrFail($reservation->trip_id);

            if (!in_array(
                $trip->status,
                ['boarding', 'in_progress'],
                true
            )) {
                throw ValidationException::withMessages([
                    'trip' => 'Embarquement non ouvert.',
                ]);
            }

            // Verifier la fenetre d'embarquement
            if (!$this->boardingWindowOpen($reservation, $trip)) {
                throw ValidationException::withMessages([
                    'trip' =>
                        'Embarquement autorise uniquement dans les 60 minutes avant le depart de cet arret.',
                ]);
            }

            // Consommer le billet
            $ticket->update([
                'status' => 'used',
                'scanned_at' => now(),
                'scanned_by_user_id' => $request->user()->id,
            ]);

            return response()->json([
                'message' => 'Billet valide. Embarquement autorise.',
                'ticket' => [
                    'id' => $ticket->id,
                    'ticket_number' => $ticket->ticket_number,
                    'status' => $ticket->status,
                    'scanned_at' => $ticket->scanned_at,
                ],
                'passenger_name' => $reservation->passenger_name,
                'reservation_reference' => $reservation->reference,
                'trip_id' => $trip->id,
            ]);
        }, 3);
    }

    private function boardingWindowOpen(
        Reservation $reservation,
        Trip $trip
    ): bool {
        $departureAt = DB::table('trip_stops')
            ->where('id', $reservation->from_trip_stop_id)
            ->where('trip_id', $trip->id)
            ->value('scheduled_departure_at');

        if (!$departureAt) {
            return false;
        }

        $departure = \Carbon\CarbonImmutable::parse($departureAt);

        return now()->greaterThanOrEqualTo(
            $departure->subMinutes(60)) && now()->lessThan($departure);
    }

    private function findTicket(string $token): Ticket
    {
        $ticket = Ticket::query()
            ->with('reservation')
            ->where('qr_token_hash', hash('sha256', $token))
            ->firstOrFail();

        $expected = hash_hmac(
            'sha256',
            $ticket->ticket_number,
            (string) config('app.key')
        );

        abort_unless(hash_equals($expected, $token), 404);

        return $ticket;
    }
}