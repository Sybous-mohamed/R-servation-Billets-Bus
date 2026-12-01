<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SqliteIsolationTest extends TestCase
{
    public function test_database_is_isolated(): void
    {
        // Verifier environnement
        $this->assertSame(
            'testing',
            app()->environment()
        );

        // Verifier moteur de base de donnees
        $this->assertSame(
            'sqlite',
            DB::connection()->getDriverName()
        );

        // Verifier base de donnees temporaire
        $this->assertSame(
            ':memory:',
            DB::connection()->getDatabaseName()
        );

        // Verifier connexion effective
        $result = DB::select('SELECT 1 AS value');

        $this->assertEquals(1, $result[0]->value);
    }
}
