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
        Schema::create('plan_transactions_models', function (Blueprint $table) {
            $table->id();
            $table->string('client_id');
            $table->string('plan_id');
            $table->decimal('amount_paid', 12, 2);
            $table->string('reference')->nullable();
            $table->string('status');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('plan_transactions_models');
    }
};
