<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PackageModel extends Model
{
    //
     protected $fillable = [
        'package_name',
        'amount'
    ];
}
