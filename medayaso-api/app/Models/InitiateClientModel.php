<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InitiateClientModel extends Model
{
    protected $fillable = [
        'user_id',
        'client_name',
        'phone_number',
        'formatted_number',
        'network',
        'client_reference_id',
        'hubtel_preapproval_id',
        'status',
        'verification_type',
        'otp_prefix'
    ];

    /**
     * Get the user (staff/merchant) who initiated this client pre-approval.
     */
    public function user(): BelongsTo
    {
        // This links 'user_id' in this table to 'id' in the 'users' table
        return $this->belongsTo(User::class, 'user_id');
    }
}