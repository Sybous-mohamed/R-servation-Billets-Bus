<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MyReservationsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $reservations = DB::table('reservations as r')
            ->join(
                'trips as t',
                't.id',
                '=',
                'r.trip_id'
            )
            ->join(
                'bus_seats as bs',
                'bs.id',
                '=',
                'r.bus_seat_id'
            )
            ->join(
                'trip_stops as departure',
                'departure.id',
                '=',
                'r.from_trip_stop_id'
            )
            ->join(
                'route_stops as departure_route',
                'departure_route.id',
                '=',
                'departure.route_stop_id'
            )
            ->join(
                'stops as origin',
                'origin.id',
                '=',
                'departure_route.stop_id'
            )
            ->join(
                'trip_stops as arrival',
                'arrival.id',
                '=',
                'r.to_trip_stop_id'
            )
            ->join(
                'route_stops as arrival_route',
                'arrival_route.id',
                '=',
                'arrival.route_stop_id'
            )
            ->join(
                'stops as destination',
                'destination.id',
                '=',
                'arrival_route.stop_id'
            )
            ->leftJoin(
                'tickets as ticket',
                'ticket.reservation_id',
                '=',
                'r.id'
            )
            // Sécurité : uniquement les réservations
            // du client connecté.
            ->where('r.user_id', $request->user()->id)
            ->select([
                'r.id',
                'r.reference',
                'r.status',
                'r.passenger_name',
                'r.amount',
                'r.currency',
                'r.hold_expires_at',
                'r.created_at',
                't.id as trip_id',
                't.status as trip_status',
                'bs.seat_number',
                'origin.city as from_city',
                'origin.name as from_station',
                'destination.city as to_city',
                'destination.name as to_station',
                'departure.scheduled_departure_at as departure_at',
                'arrival.scheduled_arrival_at as arrival_at',
                'ticket.status as ticket_status',
                'ticket.ticket_number',
            ])
            ->orderByDesc('r.id')
            ->paginate(10);

        return response()->json($reservations);
    }
}
