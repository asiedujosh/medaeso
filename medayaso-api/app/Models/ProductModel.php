<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class ProductModel extends Model
{
    //
    protected $fillable = [
        'product_name',
        'price',
        'hp_price',
        'category',
        'description',
        'image'
    ];





    /**
     * Accessor for the Image Attribute
     * This turns "products/image.jpg" into "http://127.0.0.1:8000/storage/products/image.jpg"
     */
    public function getImageAttribute($value)
    {
        if ($value) {
            return asset('storage/' . $value);
        }
        return asset('images/default-placeholder.png'); // Optional fallback
    }
}
