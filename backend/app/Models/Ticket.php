<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ticket extends Model
{
    protected $fillable = [
        'reservation_id',
        'ticket_number',
        'qr_token_hash',
        'pdf_path',
        'status',
        'issued_at',
        'scanned_at',
        'scanned_by_user_id',
    ];

    protected $casts = [
        'issued_at' => 'datetime',
        'scanned_at' => 'datetime',
    ];

    public function reservation(): BelongsTo
    {
        return $this->belongsTo(Reservation::class);
    }
}
