<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductTransactionModel extends Model
{
    //
     protected $fillable = [
        'client_id',
        'product_id',
        'product_amount',
        'charges',
        'goal_amount', // product amount + charges
        'installment_amount',
        'duration',
        'plan_type',
        'transaction_type',
        'next_deduction_date',
        'status',
    ];
    // 
    protected $appends = ['balance_remaining', 'total_paid'];

    public function transactions(){
        return $this->hasMany(ProductTransactionDetailsModel::class, 'product_transaction_id');
    }

    public function client(){
         // Use the actual model name for initiate_client_models
        return $this->belongsTo(InitiateClientModel::class, 'client_id');
    }

    public function product(){
        return $this->belongsTo(ProductModel::class, 'product_id');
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

