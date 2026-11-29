<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\RouteRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Http\Requests\Admin\ReviewRouteRequestRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RouteRequestManagementController extends Controller
{
    // GET /api/admin/route-requests
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => [
                'nullable',
                Rule::in([
                    'new',
                    'reviewing',
                    'accepted',
                    'rejected',
                    'notified',
                ]),
            ],
            'request_type' => [
                'nullable',
                Rule::in(['new_route', 'no_departure']),
            ],
            'origin_city' => [
                'nullable',
                'string',
                'max:120',
            ],
            'destination_city' => [
                'nullable',
                'string',
                'max:120',
            ],
        ]);

        $query = RouteRequest::query()
            ->with([
                'user:id,name,email',
                'fulfilledRoute',
            ]);

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['request_type'])) {
            $query->where(
                'request_type',
                $filters['request_type']
            );
        }

        if (!empty($filters['origin_city'])) {
            $query->where(
                'origin_city',
                'like',
                '%' . $filters['origin_city'] . '%'
            );
        }

        if (!empty($filters['destination_city'])) {
            $query->where(
                'destination_city',
                'like',
                '%' . $filters['destination_city'] . '%'
            );
        }

        return response()->json(
            $query->orderByDesc('id')->paginate(10)
        );
    }

    // GET /api/admin/route-requests/{routeRequest}
    public function show(
        RouteRequest $routeRequest
    ): JsonResponse {

        return response()->json([
            'data' => $routeRequest->load([
                'user:id,name,email',
                'fulfilledRoute',
            ]),
        ]);
    }

    // PATCH /api/admin/route-requests/{routeRequest}/review
    public function review(
        ReviewRouteRequestRequest $request,
        RouteRequest $routeRequest
    ): JsonResponse {

        $data = $request->validated();

        return DB::transaction(function () use (
            $routeRequest,
            $data
        ) {
            // Verrouiller la demande
            $demand = RouteRequest::query()
                ->whereKey($routeRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            $current = $demand->status;
            $target = $data['status'];

            // Repetition de la meme decision
            if ($current === $target) {

                if (
                    $target === 'accepted' &&
                    array_key_exists('fulfilled_route_id', $data) &&
                    (int) ($demand->fulfilled_route_id ?? 0) !==
                    (int) ($data['fulfilled_route_id'] ?? 0)
                ) {
                    throw ValidationException::withMessages([
                        'fulfilled_route_id' =>
                            'La demande a deja une decision differente.',
                    ]);
                }

                return response()->json([
                    'message' => 'Statut deja applique.',
                    'already_applied' => true,
                    'data' => $demand->load([
                        'user:id,name,email',
                        'fulfilledRoute',
                    ]),
                ]);
            }

            // Transitions autorisees
            $allowed = [
                'new' => ['reviewing'],
                'reviewing' => ['accepted', 'rejected'],
                'accepted' => [],
                'rejected' => [],
                'notified' => [],
            ];

            if (!in_array(
                $target,
                $allowed[$current] ?? [],
                true
            )) {
                throw ValidationException::withMessages([
                    'status' =>
                        "Transition interdite : {$current} vers {$target}.",
                ]);
            }

            $changes = [
                'status' => $target,
            ];

            // Verifier que la route dessert les villes
            // demandees dans le bon ordre.
            if ($target === 'accepted') {

                $routeId = $data['fulfilled_route_id'] ?? null;

                if ($routeId !== null) {

                    // Re-verifier que la route est active.
                    $routeIsActive = DB::table('routes')
                        ->where('id', $routeId)
                        ->where('is_active', true)
                        ->exists();

                    if (!$routeIsActive) {
                        throw ValidationException::withMessages([
                            'fulfilled_route_id' =>
                                'La route selectionnee est inactive.',
                        ]);
                    }

                    // Charger les villes dans l'ordre du trajet.
                    $stops = DB::table('route_stops')
                        ->join(
                            'stops',
                            'stops.id',
                            '=',
                            'route_stops.stop_id'
                        )
                        ->where('route_stops.route_id', $routeId)
                        ->where('stops.is_active', true)
                        ->orderBy('route_stops.stop_order')
                        ->select('stops.city')
                        ->get();

                    $origin = mb_strtolower(
                        trim($demand->origin_city)
                    );

                    $destination = mb_strtolower(
                        trim($demand->destination_city)
                    );

                    $originFound = false;
                    $routeMatches = false;

                    foreach ($stops as $stop) {

                        $city = mb_strtolower(
                            trim($stop->city)
                        );

                        if ($city === $origin) {
                            $originFound = true;
                        }

                        if (
                            $originFound &&
                            $city === $destination &&
                            $origin !== $destination
                        ) {
                            $routeMatches = true;
                            break;
                        }
                    }

                    if (!$routeMatches) {
                        throw ValidationException::withMessages([
                            'fulfilled_route_id' =>
                                'Cette route ne dessert pas les villes demandees dans le bon ordre.',
                        ]);
                    }
                }

                $changes['fulfilled_route_id'] = $routeId;
            }

            if ($target === 'rejected') {
                $changes['fulfilled_route_id'] = null;
            }

            $demand->update($changes);

            return response()->json([
                'message' => 'Demande traitee avec succes.',
                'already_applied' => false,
                'data' => $demand->fresh()->load([
                    'user:id,name,email',
                    'fulfilledRoute',
                ]),
            ]);
        }, 3);
    }


    // GET /api/admin/route-requests/summary
    public function summary(): JsonResponse
    {
        $openStatuses = ['new', 'reviewing'];

        $groups = RouteRequest::query()
            ->whereIn('status', $openStatuses)
            ->select(
                'origin_city',
                'destination_city',
                'request_type',
                'requested_for_date',
                'requested_for_time'
            )
            ->selectRaw('COUNT(*) AS demand_count')
            ->groupBy(
                'origin_city',
                'destination_city',
                'request_type',
                'requested_for_date',
                'requested_for_time'
            )
            ->orderByDesc('demand_count')
            ->limit(50)
            ->get();

        return response()->json([
            'total_open_requests' => RouteRequest::query()
                ->whereIn('status', $openStatuses)
                ->count(),

            'groups' => $groups,
        ]);
    }

}