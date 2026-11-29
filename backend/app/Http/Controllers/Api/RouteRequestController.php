<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRouteDemandRequest;
use App\Models\RouteRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RouteRequestController extends Controller
{
    // GET /api/route-requests
    public function index(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()->role === 'client',
            403,
            'Acces reserve aux clients.'
        );

        $requests = RouteRequest::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json($requests);
    }

    // POST /api/route-requests
    public function store(
        StoreRouteDemandRequest $request
    ): JsonResponse {

        abort_unless(
            $request->user()->role === 'client',
            403,
            'Acces reserve aux clients.'
        );

        $data = $request->validated();

        $origin = trim($data['origin_city']);
        $destination = trim($data['destination_city']);

        // Depart et destination differents
        if (
            mb_strtolower($origin) ===
            mb_strtolower($destination)
        ) {
            throw ValidationException::withMessages([
                'destination_city' =>
                    'La destination doit etre differente du depart.',
            ]);
        }

        // Une date est necessaire si aucun depart ne convient
        if (
            $data['request_type'] === 'no_departure' &&
            empty($data['requested_for_date'])
        ) {
            throw ValidationException::withMessages([
                'requested_for_date' =>
                    'Une date est obligatoire pour cette demande.',
            ]);
        }

        // Eviter les demandes identiques en cours
        $duplicate = RouteRequest::query()
            ->where('user_id', $request->user()->id)
            ->where('origin_city', $origin)
            ->where('destination_city', $destination)
            ->where('request_type', $data['request_type'])
            ->where(
                'requested_for_date',
                $data['requested_for_date'] ?? null
            )
            ->where(
                'requested_for_time',
                $data['requested_for_time'] ?? null
            )
            ->whereIn('status', ['new', 'reviewing'])
            ->exists();

        if ($duplicate) {
            throw ValidationException::withMessages([
                'route_request' =>
                    'Vous avez deja une demande identique en cours.',
            ]);
        }

        // Le serveur controle user_id et status
        $routeRequest = RouteRequest::create([
            'user_id' => $request->user()->id,
            'origin_city' => $origin,
            'destination_city' => $destination,
            'requested_for_date' =>
                $data['requested_for_date'] ?? null,
            'requested_for_time' =>
                $data['requested_for_time'] ?? null,
            'request_type' => $data['request_type'],
            'status' => 'new',
            'fulfilled_route_id' => null,
        ]);

        return response()->json([
            'message' => 'Demande de trajet creee avec succes.',
            'data' => $routeRequest,
        ], 201);
    }

    // GET /api/route-requests/{routeRequest}
    public function show(
        Request $request,
        RouteRequest $routeRequest
    ): JsonResponse {

        abort_unless(
            $request->user()->role === 'client',
            403,
            'Acces reserve aux clients.'
        );

        // Un client ne peut voir que ses demandes
        abort_unless(
            (int) $routeRequest->user_id ===
            (int) $request->user()->id,
            404
        );

        return response()->json([
            'data' => $routeRequest,
        ]);
    }
}
