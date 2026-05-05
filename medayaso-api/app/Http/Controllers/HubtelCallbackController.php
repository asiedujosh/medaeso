<?php

namespace App\Http\Controllers;

use App\Models\InitiateClientModel;
use App\Models\PlanTransactionsModel;
use App\Models\ProductTransactionDetailsModel;
use App\Models\ProductTransactionModel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class HubtelCallbackController extends Controller
{
    /**
     * Handle the Preapproval Status (Step 2)
     */
    public function handlePreapproval(Request $request)
    {
        // Hubtel callbacks often come as a raw JSON body
        $data = $request->all();
        
        // Log the incoming data so you can debug if things don't match
        Log::info('Hubtel Preapproval Callback Received:', $data);

        // 1. Identify the record using the Hubtel ID
        // Hubtel uses 'HubtelPreapprovalId' in the callback body
        $hubtelId = $data['HubtelPreapprovalId'] ?? null;

        if (!$hubtelId) {
            return response()->json(['message' => 'No Preapproval ID provided'], 400);
        }

        // 2. Find the initiation record you created in Step 1
        $initiation = InitiateClientModel::where('hubtel_preapproval_id', $hubtelId)->first();

        if (!$initiation) {
            Log::error("Callback received for unknown Hubtel ID: " . $hubtelId);
            return response()->json(['message' => 'Initiation record not found'], 404);
        }

        // 3. Update the status based on Hubtel's response
        // Possible statuses from Hubtel: 'APPROVED', 'DECLINED', 'EXPIRED'
        $status = strtoupper($data['PreapprovalStatus'] ?? '');

        if ($status === 'APPROVED') {
            $initiation->update([
                'status' => 'approved',
                'updated_at' => now()
            ]);
            
            Log::info("Client {$initiation->client_name} successfully approved.");
        } else {
            $initiation->update([
                'status' => 'failed', // or 'declined'
                'updated_at' => now()
            ]);
            
            Log::warning("Client {$initiation->client_name} preapproval was: " . $status);
        }

        // 4. Always return a 200 OK so Hubtel knows you received it
        return response()->json(['status' => 'success']);
    }

    /**
     * Dedicated callback for cancelAndReactivate flow (/api/hubtel/preapproval-callback)
     */
    public function handleReactivationCallback(Request $request)
    {
        $data = $request->all();
        Log::info('Hubtel Reactivation Callback Received:', $data);

        $hubtelId = $data['HubtelPreapprovalId'] ?? null;

        if (!$hubtelId) {
            Log::error('Reactivation callback missing HubtelPreapprovalId', $data);
            return response()->json(['message' => 'No Preapproval ID provided'], 400);
        }

        $client = InitiateClientModel::where('hubtel_preapproval_id', $hubtelId)->first();

        if (!$client) {
            Log::error("Reactivation callback for unknown Hubtel ID: {$hubtelId}");
            return response()->json(['message' => 'Client record not found'], 404);
        }

        $status = strtoupper($data['PreapprovalStatus'] ?? '');

        if ($status === 'APPROVED') {
            $client->update(['status' => 'approved']);
            Log::info("Reactivation approved for {$client->client_name} ({$client->formatted_number}).");
        } else {
            $client->update(['status' => 'failed']);
            Log::warning("Reactivation {$status} for {$client->client_name}.");
        }

        return response()->json(['status' => 'success']);
    }

    public function handlePlanDeduction(Request $request)
    {
        $data = $request->all();
        if (empty($data)) {
            $data = json_decode($request->getContent(), true) ?? [];
        }
        Log::info('Hubtel Plan Deduction Callback Received:', $data);

        $clientRef = $data['Data']['ClientReference']
            ?? $data['ClientReference']
            ?? $data['data']['ClientReference']
            ?? null;

        if (!$clientRef) {
            Log::error('Plan deduction callback missing ClientReference. Full payload:', $data);
            return response()->json(['message' => 'No client reference provided'], 400);
        }

        $transaction = PlanTransactionsModel::where('reference', $clientRef)->first();

        if (!$transaction) {
            Log::error("Plan deduction callback for unknown reference: {$clientRef}");
            return response()->json(['message' => 'Transaction not found'], 404);
        }

        $responseCode = $data['ResponseCode'] ?? $data['responseCode'] ?? '';
        $status       = strtolower($data['Status'] ?? $data['status'] ?? '');
        $isSuccess    = $responseCode === '0000' || $status === 'success';

        Log::info("Plan callback — ref: {$clientRef}, code: {$responseCode}, status: {$status}");

        if ($isSuccess) {
            $transaction->update(['status' => 'success']);

            $plan = $transaction->plan;
            $totalPaid = PlanTransactionsModel::where('plan_id', $plan->id)
                ->where('status', 'success')
                ->sum('amount_paid');

            if ($totalPaid >= $plan->goal_amount) {
                $plan->update(['status' => 'completed', 'next_deduction_date' => null]);
            }

            Log::info("Plan transaction {$clientRef} marked success.");
        } else {
            $transaction->update(['status' => 'failed']);
            Log::warning("Plan transaction {$clientRef} failed. Code: {$responseCode}, Status: {$status}");
        }

        return response()->json(['status' => 'success']);
    }

    public function handleProductDeduction(Request $request)
    {
        $data = $request->all();
        if (empty($data)) {
            $data = json_decode($request->getContent(), true) ?? [];
        }
        Log::info('Hubtel Product Deduction Callback Received:', $data);

        // Extract ClientReference — Hubtel sends it nested in Data or flat at top level
        $clientRef = $data['Data']['ClientReference']
            ?? $data['ClientReference']
            ?? $data['data']['ClientReference']
            ?? null;

        if (!$clientRef) {
            Log::error('Product deduction callback missing ClientReference. Full payload:', $data);
            return response()->json(['message' => 'No client reference provided'], 400);
        }

        $detail = ProductTransactionDetailsModel::where('reference', $clientRef)->first();

        if (!$detail) {
            Log::error("Product deduction callback for unknown reference: {$clientRef}");
            return response()->json(['message' => 'Transaction not found'], 404);
        }

        // Normalize response code and status — Hubtel uses mixed casing across endpoints
        $responseCode = $data['ResponseCode'] ?? $data['responseCode'] ?? '';
        $status       = strtolower($data['Status'] ?? $data['status'] ?? '');
        $isSuccess    = $responseCode === '0000' || $status === 'success';

        Log::info("Product callback — ref: {$clientRef}, code: {$responseCode}, status: {$status}");

        if ($isSuccess) {
            $detail->update(['status' => 'success']);

            $plan = ProductTransactionModel::find($detail->product_transaction_id);
            if ($plan) {
                $totalPaid = ProductTransactionDetailsModel::where('product_transaction_id', $plan->id)
                    ->where('status', 'success')
                    ->sum('amount_paid');

                if ($totalPaid >= $plan->goal_amount) {
                    $plan->update(['status' => 'completed', 'next_deduction_date' => null]);
                }
            }

            Log::info("Product transaction {$clientRef} marked success.");
        } else {
            $detail->update(['status' => 'failed']);
            Log::warning("Product transaction {$clientRef} failed. Code: {$responseCode}, Status: {$status}");
        }

        return response()->json(['status' => 'success']);
    }
}