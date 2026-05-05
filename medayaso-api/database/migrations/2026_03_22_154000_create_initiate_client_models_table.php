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
        Schema::create('initiate_client_models', function (Blueprint $table) {
            $table->id();
            // Customer Details
            $table->string('user_id');
            $table->string('client_name');
            $table->string('phone_number'); // The original number entered
            $table->string('formatted_number'); // The 233... version
            $table->string('network'); // mtn, vodafone, etc.
            
            // Hubtel Specific Identifiers
            $table->string('client_reference_id')->unique();
            $table->string('hubtel_preapproval_id')->nullable()->index();
            
            // Status Tracking
            // States: pending_otp, expired, active, cancelled
            $table->string('status')->default('pending_otp');
            
            // Verification Metadata
            $table->string('verification_type')->nullable(); // OTP or USSD
            $table->string('otp_prefix')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('initiate_client_models');
    }
};
