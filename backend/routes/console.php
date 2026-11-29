<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');


/*
|--------------------------------------------------------------------------
| Expiration automatique des réservations
|--------------------------------------------------------------------------
*/

Schedule::command('reservations:expire-holds')
    ->everyMinute()
    ->withoutOverlapping();
