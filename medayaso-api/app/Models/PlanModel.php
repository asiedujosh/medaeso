<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlanModel extends Model
{
    protected $fillable = [
        'client_id',
        'investment_name',
        'goal_amount',
        'installment_amount',
        'duration',
        'plan_type',
        'deduction_method',
        'next_deduction_date',
        'status',
    ];
    //
    protected $appends = ['balance_remaining', 'total_paid'];

    public function transactions()
    {
        return $this->hasMany(PlanTransactionsModel::class, 'plan_id');
    }

    public function client()
    {
        // Use the actual model name for initiate_client_models
        return $this->belongsTo(InitiateClientModel::class, 'client_id');
    }

    // Calculate total paid so far
    public function getTotalPaidAttribute()
    {
        return $this->transactions()->sum('amount_paid');
    }

    // Calculate balance left
    public function getBalanceRemainingAttribute()
    {
        return $this->goal_amount - $this->total_paid;
    }
}
