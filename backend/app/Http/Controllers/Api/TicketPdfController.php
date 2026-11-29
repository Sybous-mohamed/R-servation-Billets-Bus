<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Models\Ticket;
use App\Models\Trip;
use Barryvdh\DomPDF\Facade\Pdf;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\SvgWriter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TicketPdfController extends Controller
{
    public function __invoke(
        Request $request,
        Reservation $reservation
    ) {
        // 1. Verifier proprietaire
        abort_unless(
            (int) $reservation->user_id === (int) $request->user()->id,
            404
        );

        // 2. Reservation confirmee uniquement
        abort_unless($reservation->status === 'confirmed', 422);

        $ticket = Ticket::query()
            ->where('reservation_id', $reservation->id)
            ->where('status', 'valid')
            ->firstOrFail();

        $hasPayment = DB::table('payments')
            ->where('reservation_id', $reservation->id)
            ->where('status', 'paid')
            ->exists();

        abort_unless($hasPayment, 422);

        // 3. Voyage et siege
        $trip = Trip::findOrFail($reservation->trip_id);

        $seatNumber = DB::table('bus_seats')
            ->where('id', $reservation->bus_seat_id)
            ->where('bus_id', $trip->bus_id)
            ->value('seat_number');

        abort_if($seatNumber === null, 404);

        // 4. Arrets du billet
        $getStop = function (int $tripStopId) use ($trip) {
            return DB::table('trip_stops')
                ->join(
                    'route_stops',
                    'trip_stops.route_stop_id',
                    '=',
                    'route_stops.id'
                )
                ->join(
                    'stops',
                    'route_stops.stop_id',
                    '=',
                    'stops.id'
                )
                ->where('trip_stops.id', $tripStopId)
                ->where('trip_stops.trip_id', $trip->id)
                ->select(
                    'stops.name',
                    'trip_stops.scheduled_departure_at',
                    'trip_stops.scheduled_arrival_at'
                )
                ->first();
        };

        $from = $getStop($reservation->from_trip_stop_id);
        $to = $getStop($reservation->to_trip_stop_id);

        abort_unless($from && $to, 404);

        // 5. Regenerer le token existant
        $qrToken = hash_hmac(
            'sha256',
            $ticket->ticket_number,
            (string) config('app.key')
        );

        // Verifier integrite du token
        abort_unless(
            hash_equals(
                (string) $ticket->qr_token_hash,
                hash('sha256', $qrToken)
            ),
            409
        );

        // 6. QR SVG sans GD
        $qr = new QrCode(data: $qrToken, size: 220);

        $svg = (new SvgWriter())
            ->write($qr)
            ->getString();

        $qrImage = 'data:image/svg+xml;base64,' .
            base64_encode($svg);

        // 7. Generer PDF
        $pdf = Pdf::loadView('tickets.pdf', [
            'reservation' => $reservation,
            'ticket' => $ticket,
            'trip' => $trip,
            'seatNumber' => $seatNumber,
            'from' => $from,
            'to' => $to,
            'qrImage' => $qrImage,
        ])->setPaper('a4');

        return $pdf->download(
            'billet-' . $ticket->ticket_number . '.pdf'
        );
    }
}
