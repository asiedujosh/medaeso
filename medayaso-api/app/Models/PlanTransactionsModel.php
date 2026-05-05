<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlanTransactionsModel extends Model
{
    //
    protected $fillable = [
        'client_id',
        'plan_id',
        'amount_paid',
        'reference',
        'status'
    ];

    public function plan()
    {
        return $this->belongsTo(PlanModel::class, 'plan_id');
    }
}
