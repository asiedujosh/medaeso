<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductTransactionDetailsModel extends Model
{
    //
     protected $fillable = [
        'product_transaction_id',
        'client_id',
        'amount_paid',
        'reference',
        'status',
    ];

    public function product_transaction(){
         return $this->belongsTo(ProductTransactionModel::class, 'product_transaction_id');
    }
}
