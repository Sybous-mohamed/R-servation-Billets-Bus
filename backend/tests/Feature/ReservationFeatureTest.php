<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class ReservationFeatureTest extends TestCase
{
    use RefreshDatabase {
        refreshDatabase as private runLaravelRefreshDatabase;
    }

    private User $client;
    private int $tripId;
    private int $seatId;
    private array $tripStopIds = [];

    // Protection avant toute migration
    public function refreshDatabase(): void
    {
        if (
            !app()->environment('testing') ||
            config('database.default') !== 'sqlite' ||
            DB::connection()->getDatabaseName() !== ':memory:'
        ) {
            throw new RuntimeException(
                'Tests autorises uniquement avec SQLite :memory:.'
            );
        }

        $this->runLaravelRefreshDatabase();
    }

    protected function setUp(): void
    {
        parent::setUp();

        // Client de test
        $this->client = User::factory()->create();

        $this->client->forceFill([
            'role' => 'client',
            'status' => 'active',
        ])->save();

        // Bus avec un seul siege
        $busId = DB::table('buses')->insertGetId([
            'registration_number' => 'TEST-RES-001',
            'capacity' => 1,
            'status' => 'active',
        ]);

        $this->seatId = DB::table('bus_seats')->insertGetId([
            'bus_id' => $busId,
            'seat_number' => '1',
            'is_active' => true,
        ]);

        // Route Marrakech -> Settat -> Rabat
        $routeId = DB::table('routes')->insertGetId([
            'route_name' => 'Marrakech - Settat - Rabat',
            'is_active' => true,
        ]);

        $routeStopIds = [];

        foreach (
            ['Marrakech', 'Settat', 'Rabat'] as $index => $city
        ) {
            $stopId = DB::table('stops')->insertGetId([
                'name' => 'Gare ' . $city,
                'city' => $city,
                'is_active' => true,
            ]);

            $routeStopIds[] = DB::table('route_stops')
                ->insertGetId([
                    'route_id' => $routeId,
                    'stop_id' => $stopId,
                    'stop_order' => $index + 1,
                ]);
        }

        // Tarifs des trois segments possibles
        foreach ([
            [0, 1, 100],
            [1, 2, 120],
            [0, 2, 200],
        ] as [$from, $to, $amount]) {
            DB::table('route_fares')->insert([
                'route_id' => $routeId,
                'from_route_stop_id' => $routeStopIds[$from],
                'to_route_stop_id' => $routeStopIds[$to],
                'amount' => $amount,
                'currency' => 'MAD',
            ]);
        }

        // Voyage prevu dans deux jours
        $departure = now()->addDays(2);

        $this->tripId = DB::table('trips')->insertGetId([
            'route_id' => $routeId,
            'bus_id' => $busId,
            'departure_at' => $departure,
            'expected_arrival_at' =>
                $departure->copy()->addHours(2),
            'status' => 'scheduled',
        ]);

        // Trois arrets du voyage
        foreach ($routeStopIds as $index => $routeStopId) {
            $time = $departure->copy()->addHours($index);

            $this->tripStopIds[] = DB::table('trip_stops')
                ->insertGetId([
                    'trip_id' => $this->tripId,
                    'route_stop_id' => $routeStopId,
                    'stop_order' => $index + 1,
                    'scheduled_arrival_at' =>
                        $index === 0 ? null : $time,
                    'scheduled_departure_at' =>
                        $index === 2 ? null : $time,
                ]);
        }
    }

    private function payload(int $from = 0, int $to = 2): array
    {
        return [
            'trip_id' => $this->tripId,
            'bus_seat_id' => $this->seatId,
            'from_trip_stop_id' => $this->tripStopIds[$from],
            'to_trip_stop_id' => $this->tripStopIds[$to],
            'passenger_name' => 'Client Test',
            'passenger_phone' => '0600000000',
        ];
    }

    public function test_client_can_create_reservation(): void
    {
        $this->actingAs($this->client, 'web');

        $response = $this->postJson(
            '/api/reservations',
            $this->payload()
        );

        $response
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending_payment')
            ->assertJsonPath('data.bus_seat_id', $this->seatId);

        $this->assertNotNull(
            $response->json('data.hold_expires_at')
        );

        $this->assertDatabaseCount('reservations', 1);
    }

    public function test_same_seat_cannot_be_reserved_twice(): void
    {
        $this->actingAs($this->client, 'web');

        $this->postJson(
            '/api/reservations',
            $this->payload(0, 2)
        )->assertCreated();

        // Segment qui chevauche le premier
        $this->postJson(
            '/api/reservations',
            $this->payload(0, 1)
        )->assertStatus(422);

        $this->assertDatabaseCount('reservations', 1);
    }

    public function test_same_seat_can_be_reused_on_adjacent_segments(): void
    {
        $this->actingAs($this->client, 'web');

        // Marrakech -> Settat
        $this->postJson(
            '/api/reservations',
            $this->payload(0, 1)
        )->assertCreated();

        // Settat -> Rabat
        $this->postJson(
            '/api/reservations',
            $this->payload(1, 2)
        )->assertCreated();

        $this->assertDatabaseCount('reservations', 2);
    }

    public function test_expired_hold_releases_seat(): void
    {
        $this->actingAs($this->client, 'web');

        $response = $this->postJson(
            '/api/reservations',
            $this->payload()
        )->assertCreated();

        $reservationId = $response->json('data.id');

        // Simulation expiration du hold
        DB::table('reservations')
            ->where('id', $reservationId)
            ->update([
                'hold_expires_at' => now()->subMinute(),
            ]);

        // Le meme siege devient reservable
        $this->postJson(
            '/api/reservations',
            $this->payload()
        )->assertCreated();

        $this->assertDatabaseCount('reservations', 2);
    }

    public function test_invalid_reservation_is_rejected(): void
    {
        $this->actingAs($this->client, 'web');

        // Nom obligatoire
        $payload = $this->payload();
        unset($payload['passenger_name']);

        $this->postJson('/api/reservations', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors('passenger_name');

        // Sens inverse Rabat -> Marrakech
        $this->postJson(
            '/api/reservations',
            $this->payload(2, 0)
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('segment');

        $this->assertDatabaseCount('reservations', 0);
    }
}
