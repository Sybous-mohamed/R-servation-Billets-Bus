<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AuthRolesTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertSame('testing', app()->environment());
        $this->assertSame('sqlite', DB::connection()->getDriverName());
        $this->assertSame(':memory:', DB::connection()->getDatabaseName());
    }

    public function test_client_cannot_access_admin(): void
    {
        $client = new User();
        $client->id = 9001;
        $client->role = 'client';
        $client->status = 'active';

        $this->actingAs($client, 'web');

        $this->getJson('/api/admin/check')
            ->assertStatus(403);
    }

    public function test_admin_can_access_admin(): void
    {
        $admin = new User();
        $admin->id = 9002;
        $admin->role = 'admin';
        $admin->status = 'active';

        $this->actingAs($admin, 'web');

        $this->getJson('/api/admin/check')
            ->assertStatus(200);
    }

    public function test_inactive_admin_cannot_access_admin(): void
    {
        $admin = new User();
        $admin->id = 9003;
        $admin->role = 'admin';
        $admin->status = 'inactive';

        $this->actingAs($admin, 'web');

        $this->getJson('/api/admin/check')
            ->assertStatus(403);
    }
}
