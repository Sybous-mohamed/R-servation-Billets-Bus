<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ApiAccessSecurityTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Protection contre l'utilisation de MySQL reel
        $this->assertSame(
            'testing',
            app()->environment()
        );

        $this->assertSame(
            'sqlite',
            DB::connection()->getDriverName()
        );

        $this->assertSame(
            ':memory:',
            DB::connection()->getDatabaseName()
        );
    }

    public function test_guest_cannot_access_client_apis(): void
    {
        $this->getJson('/api/me')
            ->assertStatus(401);

        $this->getJson('/api/route-requests')
            ->assertStatus(401);

        $this->getJson('/api/reservations/999999/ticket')
            ->assertStatus(401);
    }

    public function test_guest_cannot_access_admin_apis(): void
    {
        $this->getJson('/api/admin/check')
            ->assertStatus(401);

        $this->getJson('/api/admin/route-requests')
            ->assertStatus(401);

        $this->postJson('/api/admin/tickets/scan', [
            'qr_token' => str_repeat('0', 64),
        ])->assertStatus(401);
    }
}
