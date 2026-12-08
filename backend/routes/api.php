<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\Api\AuthController;

use App\Http\Controllers\Api\Admin\BusController;
use App\Http\Controllers\Api\Admin\StopController;
use App\Http\Controllers\Api\Admin\RouteController;
use App\Http\Controllers\Api\Admin\RecurringScheduleController;
use App\Http\Controllers\Api\Admin\TripController;
use App\Http\Controllers\Api\Admin\RecurringTripGenerationController;
use App\Http\Controllers\Api\Admin\CancellationReviewController;
use App\Http\Controllers\Api\SeatAvailabilityController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\PaymentSimulationController;
use App\Http\Controllers\Api\CancellationRequestController;
use App\Http\Controllers\Api\TicketPdfController;
use App\Http\Controllers\Api\Admin\TicketScanController;
use App\Http\Controllers\Api\RouteRequestController;
use App\Http\Controllers\Api\Admin\RouteRequestManagementController;

Route::get('/status', function () {
    DB::select('SELECT 1');

    return response()->json([
        'backend' => 'Laravel OK',
        'database' => 'MySQL Connected'
    ]);
});

Route::get('/ping', function () {
    return response()->json([
        'message' => 'Laravel API OK'
    ]);
});

// Authentification

// Routes publiques
Route::middleware('throttle:5,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Routes protégées
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::patch('/me', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/me/avatar', [AuthController::class, 'uploadAvatar'])
        ->middleware('auth:sanctum');

    Route::delete('/me/avatar', [AuthController::class, 'deleteAvatar'])
        ->middleware('auth:sanctum');
    Route::get(
        'trips/{trip}/seat-availability',
        SeatAvailabilityController::class
    );
    Route::post(
        'reservations',
        [ReservationController::class, 'store']
    );

    Route::post(
        'reservations/{reservation}/simulate-payment',
        PaymentSimulationController::class
    );

    Route::post(
        'reservations/{reservation}/request-cancellation',
        [CancellationRequestController::class, 'store']
    );

    Route::get(
        'reservations/{reservation}/ticket',
        TicketPdfController::class
    );

    Route::get(
        'route-requests',
        [RouteRequestController::class, 'index']
    );

    Route::post(
        'route-requests',
        [RouteRequestController::class, 'store']
    )->middleware('throttle:10,1');

    Route::get(
        'route-requests/{routeRequest}',
        [RouteRequestController::class, 'show']
    );


});

// Test d'accès administrateur
Route::middleware(['auth:sanctum', 'admin'])
    ->get('/admin/check', function () {
        return response()->json([
            'message' => 'Bienvenue dans espace Admin',
            'role' => 'admin',
        ]);
    });

// Admin - Gestion des Bus
Route::middleware(['auth:sanctum', 'admin'])
    ->prefix('admin')
    ->group(function () {

        Route::apiResource('buses', BusController::class);
        Route::apiResource('stops', StopController::class);
        Route::apiResource('routes', RouteController::class);
        Route::apiResource(
            'recurring-schedules',
            RecurringScheduleController::class
        )->only(['index', 'store', 'show', 'update', 'destroy']);

        Route::apiResource(
            'trips',
            TripController::class
        )->only(['index', 'store', 'show']);

        // Génération automatique des voyages
        Route::post(
            'recurring-schedules/{recurringSchedule}/generate-trips',
            RecurringTripGenerationController::class
        );

        Route::patch(
            'trips/{trip}/status',
            [TripController::class, 'updateStatus']
        );


        Route::get(
            'cancellation-requests',
            [CancellationReviewController::class, 'index']
        );

        Route::patch(
            'cancellation-requests/{cancellationRequest}/review',
            [CancellationReviewController::class, 'review']
        );

        // Verification QR sans consommation
        Route::post(
            'tickets/verify',
            [TicketScanController::class, 'verify']
        );

        // Scan QR et embarquement
        Route::post(
            'tickets/scan',
            [TicketScanController::class, 'scan']
        );

        Route::get(
            'route-requests/summary',
            [RouteRequestManagementController::class, 'summary']
        );

        // Admin - Demandes de trajets
        Route::get(
            'route-requests',
            [RouteRequestManagementController::class, 'index']
        );

        Route::get(
            'route-requests/{routeRequest}',
            [RouteRequestManagementController::class, 'show']
        );

        Route::patch(
            'route-requests/{routeRequest}/review',
            [RouteRequestManagementController::class, 'review']
        );

});

Route::get('/public/cities', [
    \App\Http\Controllers\Api\TripCatalogController::class,
    'cities'
]);

Route::get('/trip-search', [
    \App\Http\Controllers\Api\TripCatalogController::class,
    'search'
])->middleware('auth:sanctum');


Route::get(
    '/my-reservations',
    \App\Http\Controllers\Api\MyReservationsController::class
)->middleware('auth:sanctum');
