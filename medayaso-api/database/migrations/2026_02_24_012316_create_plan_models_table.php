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
        Schema::create('plan_models', function (Blueprint $table) {
            $table->id();
            $table->string('client_id');
            $table->string('investment_name');
            $table->decimal('goal_amount', 12, 2);
            $table->decimal('installment_amount', 12, 2);
            $table->string('duration');
            $table->string('plan_type'); 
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
        Schema::dropIfExists('plan_models');
    }
};
