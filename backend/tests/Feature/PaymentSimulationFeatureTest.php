<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class PaymentSimulationFeatureTest extends TestCase
{
    use RefreshDatabase {
        refreshDatabase as private runLaravelRefreshDatabase;
    }

    private User $client;
    private int $reservationId;

    // Protection AVANT toute migration automatique.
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

        $this->client = User::factory()->create();

        $this->client->forceFill([
            'role' => 'client',
            'status' => 'active',
        ])->save();

        // Bus et siege
        $busId = DB::table('buses')->insertGetId([
            'registration_number' => 'TEST-BUS-001',
            'capacity' => 1,
            'status' => 'active',
        ]);

        $seatId = DB::table('bus_seats')->insertGetId([
            'bus_id' => $busId,
            'seat_number' => '1',
            'is_active' => true,
        ]);

        // Route et arrets
        $routeId = DB::table('routes')->insertGetId([
            'route_name' => 'Marrakech - Rabat TEST',
            'is_active' => true,
        ]);

        $stop1 = DB::table('stops')->insertGetId([
            'name' => 'Gare Marrakech',
            'city' => 'Marrakech',
        ]);

        $stop2 = DB::table('stops')->insertGetId([
            'name' => 'Gare Rabat',
            'city' => 'Rabat',
        ]);

        $routeStop1 = DB::table('route_stops')->insertGetId([
            'route_id' => $routeId,
            'stop_id' => $stop1,
            'stop_order' => 1,
        ]);

        $routeStop2 = DB::table('route_stops')->insertGetId([
            'route_id' => $routeId,
            'stop_id' => $stop2,
            'stop_order' => 2,
        ]);

        // Voyage dans le futur
        $departure = now()->addDays(2);
        $arrival = $departure->copy()->addHours(2);

        $tripId = DB::table('trips')->insertGetId([
            'route_id' => $routeId,
            'bus_id' => $busId,
            'departure_at' => $departure,
            'expected_arrival_at' => $arrival,
            'status' => 'scheduled',
        ]);

        $tripStop1 = DB::table('trip_stops')->insertGetId([
            'trip_id' => $tripId,
            'route_stop_id' => $routeStop1,
            'stop_order' => 1,
            'scheduled_departure_at' => $departure,
        ]);

        $tripStop2 = DB::table('trip_stops')->insertGetId([
            'trip_id' => $tripId,
            'route_stop_id' => $routeStop2,
            'stop_order' => 2,
            'scheduled_arrival_at' => $arrival,
        ]);

        // Reservation de test, non payee
        $this->reservationId = DB::table('reservations')
            ->insertGetId([
                'reference' => 'RES-TEST-001',
                'user_id' => $this->client->id,
                'trip_id' => $tripId,
                'bus_seat_id' => $seatId,
                'from_trip_stop_id' => $tripStop1,
                'to_trip_stop_id' => $tripStop2,
                'from_stop_order' => 1,
                'to_stop_order' => 2,
                'passenger_name' => 'Client Test',
                'amount' => 150,
                'currency' => 'MAD',
                'status' => 'pending_payment',
                'hold_expires_at' => now()->addMinutes(15),
            ]);
    }

    public function test_payment_confirms_reservation_and_generates_ticket(): void
    {
        $url = "/api/reservations/{$this->reservationId}/simulate-payment";

        $this->actingAs($this->client, 'web');

        $this->postJson($url)
            ->assertOk()
            ->assertJsonPath('data.already_paid', false)
            ->assertJsonPath('data.reservation.status', 'confirmed')
            ->assertJsonPath('data.payment.status', 'paid')
            ->assertJsonPath('data.ticket.status', 'valid');

        $this->assertDatabaseHas('reservations', [
            'id' => $this->reservationId,
            'status' => 'confirmed',
        ]);

        $this->assertDatabaseHas('payments', [
            'reservation_id' => $this->reservationId,
            'status' => 'paid',
        ]);

        $this->assertDatabaseHas('tickets', [
            'reservation_id' => $this->reservationId,
            'status' => 'valid',
        ]);

        // Deuxieme paiement : aucun doublon
        $this->postJson($url)
            ->assertOk()
            ->assertJsonPath('data.already_paid', true);

        $this->assertSame(
            1,
            DB::table('payments')
                ->where('reservation_id', $this->reservationId)
                ->count()
        );

        $this->assertSame(
            1,
            DB::table('tickets')
                ->where('reservation_id', $this->reservationId)
                ->count()
        );
    }

    public function test_expired_reservation_cannot_be_paid(): void
    {
        DB::table('reservations')
            ->where('id', $this->reservationId)
            ->update([
                'hold_expires_at' => now()->subMinute(),
            ]);

        $this->actingAs($this->client, 'web');

        $this->postJson(
            "/api/reservations/{$this->reservationId}/simulate-payment"
        )->assertStatus(422);

        $this->assertDatabaseMissing('payments', [
            'reservation_id' => $this->reservationId,
        ]);

        $this->assertDatabaseMissing('tickets', [
            'reservation_id' => $this->reservationId,
        ]);
    }

    public function test_other_client_cannot_pay_reservation(): void
    {
        $otherClient = User::factory()->create();

        $otherClient->forceFill([
            'role' => 'client',
            'status' => 'active',
        ])->save();

        $this->actingAs($otherClient, 'web');

        $this->postJson(
            "/api/reservations/{$this->reservationId}/simulate-payment"
        )->assertStatus(404);
    }
}
