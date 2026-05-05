<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('product_transaction_models', function (Blueprint $table) {
            $table->id();
            $table->string('client_id');
            $table->string('product_id');
            $table->decimal('product_amount');
            $table->decimal('charges');
            $table->string('goal_amount', 12, 2);
            $table->decimal('installment_amount', 12, 2)->nullable();
            $table->string('duration')->nullable(); // 
            $table->string('plan_type')->nullable(); // monthly / weekly
             $table->string('transaction_type'); 
            $table->date('next_deduction_date')->nullable(); 
            $table->string('status')->default('active');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('product_transaction_models');
    }
};
