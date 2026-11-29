<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RouteRequest extends Model
{
    protected $table = 'route_requests';

    protected $fillable = [
        'user_id',
        'origin_city',
        'destination_city',
        'requested_for_date',
        'requested_for_time',
        'request_type',
        'status',
        'fulfilled_route_id',
    ];

    protected $casts = [
        'requested_for_date' => 'date:Y-m-d',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function fulfilledRoute(): BelongsTo
    {
        return $this->belongsTo(
            Route::class,
            'fulfilled_route_id'
        );
    }
}
