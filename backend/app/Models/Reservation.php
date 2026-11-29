<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reservation extends Model
{
    protected $fillable = [
        'reference',
        'user_id',
        'trip_id',
        'bus_seat_id',
        'from_trip_stop_id',
        'to_trip_stop_id',
        'from_stop_order',
        'to_stop_order',
        'passenger_name',
        'passenger_phone',
        'amount',
        'currency',
        'status',
        'hold_expires_at',
        'confirmed_at',
        'cancelled_at',
    ];

    protected $casts = [
        'hold_expires_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'amount' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function busSeat(): BelongsTo
    {
        return $this->belongsTo(BusSeat::class);
    }
}
