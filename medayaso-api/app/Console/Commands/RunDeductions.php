<?php

namespace App\Console\Commands;

use App\Models\PlanModel;
use App\Models\PlanTransactionsModel;
use App\Models\ProductTransactionModel;
use App\Models\ProductTransactionDetailsModel;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class RunDeductions extends Command
{
    protected $signature = 'deductions:run';
    protected $description = 'Process all due plan and product deductions';

    protected string $posSalesId;
    protected string $authHeader;

    public function handle(): void
    {
        $this->posSalesId = config('services.hubtel.pos_sales_id');
        $username         = config('services.hubtel.secret');
        $password         = config('services.hubtel.key');
        $this->authHeader = 'Basic ' . base64_encode($username . ':' . $password);

        $this->info('[' . now()->toDateTimeString() . '] Starting deduction cycle...');

        $this->info('--- Plan Deductions ---');
        $this->runPlanDeductions();

        $this->info('--- Product Deductions ---');
        $this->runProductDeductions();

        $this->info('[' . now()->toDateTimeString() . '] Deduction cycle complete.');
    }

    private function runPlanDeductions(): void
    {
        $duePlans = PlanModel::where('status', 'active')
            ->whereDate('next_deduction_date', '<=', now()->toDateString())
            ->get();

        if ($duePlans->isEmpty()) {
            $this->line('  No active plans due today.');
            return;
        }

        $this->line("  Found {$duePlans->count()} due plan(s).");

        foreach ($duePlans as $plan) {
            $totalPaid = PlanTransactionsModel::where('plan_id', $plan->id)
                ->where('status', 'success')
                ->sum('amount_paid');

            if ($totalPaid >= $plan->goal_amount) {
                $plan->update(['status' => 'completed', 'next_deduction_date' => null]);
                $this->line("  Plan #{$plan->id} ({$plan->investment_name}): marked COMPLETED.");
                continue;
            }

            $result  = $this->chargePlan($plan);
            $newDate = $this->advanceDate($plan->plan_type, $plan->next_deduction_date);
            $plan->update(['next_deduction_date' => $newDate]);

            $label      = $result['success'] ? 'initiated' : 'FAILED';
            $clientName = $plan->client->client_name ?? 'Unknown';
            $this->line("  Plan #{$plan->id} ({$clientName}): charge {$label}. Next: {$newDate}");
        }
    }

    private function runProductDeductions(): void
    {
        $dueProducts = ProductTransactionModel::where('status', 'active')
            ->whereDate('next_deduction_date', '<=', now()->toDateString())
            ->get();

        if ($dueProducts->isEmpty()) {
            $this->line('  No active product plans due today.');
            return;
        }

        $this->line("  Found {$dueProducts->count()} due product plan(s).");

        foreach ($dueProducts as $transaction) {
            $totalPaid = ProductTransactionDetailsModel::where('product_transaction_id', $transaction->id)
                ->where('status', 'success')
                ->sum('amount_paid');

            if ($totalPaid >= $transaction->goal_amount) {
                $transaction->update(['status' => 'completed', 'next_deduction_date' => null]);
                $this->line("  Product plan #{$transaction->id}: marked COMPLETED.");
                continue;
            }

            $result  = $this->chargeProduct($transaction);
            $newDate = $this->advanceDate($transaction->plan_type, $transaction->next_deduction_date);
            $transaction->update(['next_deduction_date' => $newDate]);

            $label      = $result['success'] ? 'initiated' : 'FAILED';
            $clientName = $transaction->client->client_name ?? 'Unknown';
            $this->line("  Product plan #{$transaction->id} ({$clientName}): charge {$label}. Next: {$newDate}");
        }
    }

    private function chargePlan(PlanModel $plan): array
    {
        $client = $plan->client;

        if (!$client) {
            return ['success' => false, 'message' => "No client for plan #{$plan->id}."];
        }

        if (!in_array($client->status, ['approved', 'active'])) {
            return ['success' => false, 'message' => "Client '{$client->client_name}' not approved."];
        }

        $clientRef   = Str::upper(Str::random(15));
        $transaction = PlanTransactionsModel::create([
            'client_id'   => $plan->client_id,
            'plan_id'     => $plan->id,
            'amount_paid' => $plan->installment_amount,
            'reference'   => $clientRef,
            'status'      => 'pending',
        ]);

        $channel = strtolower($client->network) === 'mtn'
            ? 'mtn-gh-direct-debit'
            : 'vodafone-gh-direct-debit';

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post(
                "https://rmp.hubtel.com/merchantaccount/merchants/{$this->posSalesId}/receive/mobilemoney",
                [
                    'CustomerName'       => $client->client_name,
                    'CustomerMsisdn'     => $client->formatted_number,
                    'Channel'            => $channel,
                    'Amount'             => $plan->installment_amount,
                    'PrimaryCallbackUrl' => config('services.hubtel.plan_callback_url'),
                    'Description'        => "Installment for {$plan->investment_name}",
                    'ClientReference'    => $clientRef,
                ]
            );

            $data = $response->json();

            // 0001 = accepted/queued by Hubtel (async); callback confirms final status
            $responseCode = $data['responseCode'] ?? $data['ResponseCode'] ?? '';
            if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                return ['success' => true, 'reference' => $clientRef];
            }

            $transaction->update(['status' => 'failed']);
            return ['success' => false, 'message' => $data['message'] ?? 'Hubtel charge failed.'];

        } catch (\Exception $e) {
            $transaction->update(['status' => 'failed']);
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }

    private function chargeProduct(ProductTransactionModel $transaction): array
    {
        $client = $transaction->client;

        if (!$client) {
            return ['success' => false, 'message' => "No client for product plan #{$transaction->id}."];
        }

        if (!in_array($client->status, ['approved', 'active'])) {
            return ['success' => false, 'message' => "Client '{$client->client_name}' not approved."];
        }

        $clientRef = Str::upper(Str::random(15));
        $detail    = ProductTransactionDetailsModel::create([
            'product_transaction_id' => $transaction->id,
            'client_id'              => $transaction->client_id,
            'amount_paid'            => $transaction->installment_amount ?? $transaction->goal_amount,
            'reference'              => $clientRef,
            'status'                 => 'pending',
        ]);

        $channel = strtolower($client->network) === 'mtn'
            ? 'mtn-gh-direct-debit'
            : 'vodafone-gh-direct-debit';

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post(
                "https://rmp.hubtel.com/merchantaccount/merchants/{$this->posSalesId}/receive/mobilemoney",
                [
                    'CustomerName'       => $client->client_name,
                    'CustomerMsisdn'     => $client->formatted_number,
                    'Channel'            => $channel,
                    'Amount'             => $detail->amount_paid,
                    'PrimaryCallbackUrl' => url('/api/callbacks/hubtel/product'),
                    'Description'        => "Installment for product plan #{$transaction->id}",
                    'ClientReference'    => $clientRef,
                ]
            );

            $data         = $response->json();
            $responseCode = $data['ResponseCode'] ?? $data['responseCode'] ?? '';

            if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                return ['success' => true, 'reference' => $clientRef];
            }

            $detail->update(['status' => 'failed']);
            return ['success' => false, 'message' => $data['Message'] ?? $data['message'] ?? 'Hubtel charge failed.'];

        } catch (\Exception $e) {
            $detail->update(['status' => 'failed']);
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }

    private function advanceDate(?string $planType, $fromDate = null): ?string
    {
        if (!$planType) {
            return null;
        }

        $date = $fromDate ? Carbon::parse($fromDate) : Carbon::now();

        return match (strtolower($planType)) {
            'daily'   => $date->addDay()->toDateString(),
            'weekly'  => $date->addWeek()->toDateString(),
            'monthly' => $date->addMonth()->toDateString(),
            'yearly'  => $date->addYear()->toDateString(),
            default   => $date->addDay()->toDateString(),
        };
    }
}
