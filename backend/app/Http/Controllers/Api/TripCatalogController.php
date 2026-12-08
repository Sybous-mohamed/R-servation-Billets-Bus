<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Services\SeatAvailabilityService;
use Carbon\Carbon;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TripCatalogController extends Controller
{
    // Liste des villes disponibles dans notre entreprise
    public function cities(): JsonResponse
    {
        $cities = DB::table('stops')
            ->where('is_active', true)
            ->distinct()
            ->orderBy('city')
            ->pluck('city');

        return response()->json([
            'data' => $cities,
        ]);
    }

    // Recherche des vrais voyages
    public function search(
        Request $request,
        SeatAvailabilityService $availability
    ): JsonResponse {

        $data = $request->validate([
            'from' => [
                'required',
                'string',
                'max:120',
                'different:to',
            ],
            'to' => [
                'required',
                'string',
                'max:120',
            ],
            'date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:today',
            ],
            'passengers' => [
                'sometimes',
                'integer',
                'between:1,4',
            ],
        ]);

        $passengers = (int) ($data['passengers'] ?? 1);

        $trips = DB::table('trips as t')
            ->join('routes as r', 'r.id', '=', 't.route_id')
            ->join('buses as b', 'b.id', '=', 't.bus_id')

            ->join(
                'trip_stops as ts_from',
                'ts_from.trip_id',
                '=',
                't.id'
            )
            ->join(
                'route_stops as rs_from',
                'rs_from.id',
                '=',
                'ts_from.route_stop_id'
            )
            ->join(
                'stops as s_from',
                's_from.id',
                '=',
                'rs_from.stop_id'
            )

            ->join(
                'trip_stops as ts_to',
                'ts_to.trip_id',
                '=',
                't.id'
            )
            ->join(
                'route_stops as rs_to',
                'rs_to.id',
                '=',
                'ts_to.route_stop_id'
            )
            ->join(
                'stops as s_to',
                's_to.id',
                '=',
                'rs_to.stop_id'
            )

            ->join('route_fares as f', function (JoinClause $join) {
                $join->on('f.route_id', '=', 't.route_id')
                    ->on(
                        'f.from_route_stop_id',
                        '=',
                        'rs_from.id'
                    )
                    ->on(
                        'f.to_route_stop_id',
                        '=',
                        'rs_to.id'
                    );
            })

            ->whereIn('t.status', ['scheduled', 'boarding'])
            ->where('r.is_active', true)
            ->where('b.status', 'active')
            ->where('s_from.is_active', true)
            ->where('s_to.is_active', true)

            ->where('s_from.city', $data['from'])
            ->where('s_to.city', $data['to'])

            ->whereColumn(
                'ts_from.stop_order',
                '<',
                'ts_to.stop_order'
            )
            ->whereDate(
                'ts_from.scheduled_departure_at',
                $data['date']
            )
            ->where(
                'ts_from.scheduled_departure_at',
                '>',
                now()
            )

            ->select([
                't.id as trip_id',
                't.bus_id',
                't.expected_arrival_at',
                'r.route_name',
                'b.bus_name',
                'b.registration_number',
                'ts_from.id as from_trip_stop_id',
                'ts_to.id as to_trip_stop_id',
                'ts_from.scheduled_departure_at as departure_at',
                'ts_to.scheduled_arrival_at as arrival_at',
                'f.amount as price',
                'f.currency',
            ])

            ->orderBy('ts_from.scheduled_departure_at')
            ->limit(50)
            ->get();

        $results = [];

        foreach ($trips as $row) {
            $trip = Trip::find($row->trip_id);

            if (!$trip) {
                continue;
            }

            try {
                $seats = $availability->getAvailability(
                    $trip,
                    (int) $row->from_trip_stop_id,
                    (int) $row->to_trip_stop_id
                );
            } catch (ValidationException $exception) {
                continue;
            }

            if ($seats['available_count'] < $passengers) {
                continue;
            }

            $stops = DB::table('trip_stops as ts')
                ->join(
                    'route_stops as rs',
                    'rs.id',
                    '=',
                    'ts.route_stop_id'
                )
                ->join('stops as s', 's.id', '=', 'rs.stop_id')
                ->where('ts.trip_id', $row->trip_id)
                ->orderBy('ts.stop_order')
                ->select([
                    'ts.stop_order',
                    's.name',
                    's.city',
                    'ts.scheduled_arrival_at',
                    'ts.scheduled_departure_at',
                ])
                ->get();

            $equipments = DB::table('bus_equipments as be')
                ->join(
                    'equipments as e',
                    'e.id',
                    '=',
                    'be.equipment_id'
                )
                ->where('be.bus_id', $row->bus_id)
                ->pluck('e.name');

            $arrival = $row->arrival_at
                ?: $row->expected_arrival_at;

            $duration = $arrival
                ? max(
                    0,
                    (int) Carbon::parse($row->departure_at)
                        ->diffInMinutes(Carbon::parse($arrival))
                )
                : null;

            $results[] = [
                'trip_id' => (int) $row->trip_id,
                'route_name' => $row->route_name,
                'from' => $data['from'],
                'to' => $data['to'],
                'departure_at' => $row->departure_at,
                'arrival_at' => $arrival,
                'duration_minutes' => $duration,
                'price' => $row->price,
                'currency' => $row->currency,
                'bus_name' => $row->bus_name,
                'registration_number' =>
                    $row->registration_number,
                'from_trip_stop_id' =>
                    (int) $row->from_trip_stop_id,
                'to_trip_stop_id' =>
                    (int) $row->to_trip_stop_id,
                'seats_available' =>
                    $seats['available_count'],
                'seats_total' =>
                    $seats['total_seats'],
                'equipments' => $equipments,
                'stops' => $stops,
            ];
        }

        return response()->json([
            'data' => $results,
        ]);
    }
}
