<?php

namespace App\Http\Controllers;

use App\Models\PlanModel;
use App\Models\PlanTransactionsModel;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class PlanController extends Controller
{
    protected string $posSalesId;
    protected string $authHeader;

    public function __construct()
    {
        $this->posSalesId = config('services.hubtel.pos_sales_id');
        $username = config('services.hubtel.secret');
        $password = config('services.hubtel.key');
        $this->authHeader = 'Basic ' . base64_encode($username . ':' . $password);
    }

    public function start_plan(Request $request)
    {
        Log::info('start_plan — incoming request', $request->all());

        $validated = $request->validate([
            'investment_name'   => 'required|string',
            'clientId'          => 'required|exists:initiate_client_models,id',
            'goalAmount'        => 'required|numeric',
            'installmentAmount' => 'required|numeric',
            'duration'          => 'required|string',
            'planType'          => 'required|string',
        ]);

        return DB::transaction(function () use ($validated) {
            $plan = PlanModel::updateOrCreate(
                [
                    'client_id'       => $validated['clientId'],
                    'investment_name' => $validated['investment_name'],
                ],
                [
                    'goal_amount'         => $validated['goalAmount'],
                    'installment_amount'  => $validated['installmentAmount'],
                    'duration'            => $validated['duration'],
                    'plan_type'           => $validated['planType'],
                    'status'              => 'active',
                    'next_deduction_date' => $this->calculateNextDate($validated['planType']),
                ]
            );

            $result = $this->chargePlan($plan);

            if (!$result['success']) {
                return response()->json([
                    'success' => false,
                    'message' => $result['message'],
                ], 400);
            }

            return response()->json([
                'success'   => true,
                'message'   => 'Plan started and MoMo deduction initiated.',
                'plan'      => $plan->load('client'),
                'reference' => $result['reference'],
            ], 201);
        });
    }

    public function manualTriggerDeductions()
    {
        $duePlans = PlanModel::where('status', 'active')
            ->whereDate('next_deduction_date', '<=', now()->toDateString())
            ->get();

        if ($duePlans->isEmpty()) {
            return response()->json(['message' => 'No active plans are currently due today.']);
        }

        $results = [];
        foreach ($duePlans as $plan) {
            $totalPaid = PlanTransactionsModel::where('plan_id', $plan->id)
                ->where('status', 'success')
                ->sum('amount_paid');

            if ($totalPaid >= $plan->goal_amount) {
                $plan->update(['status' => 'completed', 'next_deduction_date' => null]);
                continue;
            }

            $result  = $this->chargePlan($plan);
            $oldDate = $plan->next_deduction_date;

            if ($result['success']) {
                $newDate = $this->calculateNextDate($plan->plan_type, $oldDate);
                $plan->update(['next_deduction_date' => $newDate]);
            } else {
                $newDate = $oldDate;
            }

            $results[] = [
                'client'            => $plan->client->client_name ?? 'Unknown',
                'plan'              => $plan->investment_name,
                'charge_status'     => $result['success'] ? 'initiated' : 'failed',
                'charge_message'    => $result['message'] ?? null,
                'previous_due_date' => $oldDate,
                'new_next_date'     => $newDate,
            ];
        }

        return response()->json([
            'message'   => 'Deduction cycle completed.',
            'processed' => count($results),
            'results'   => $results,
        ]);
    }

    private function chargePlan(PlanModel $plan): array
    {
        $client = $plan->client;

        if (!$client) {
            return ['success' => false, 'message' => "No client record found for ID {$plan->client_id}."];
        }

        if (!in_array($client->status, ['approved', 'active'])) {
            return ['success' => false, 'message' => "Client '{$client->client_name}' pre-approval status is '{$client->status}' — must be 'approved' before charging."];
        }

        $clientRef = Str::upper(Str::random(15));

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

        $hubtelPayload = [
            'CustomerName'       => $client->client_name,
            'CustomerMsisdn'     => $client->formatted_number,
            'Channel'            => $channel,
            'Amount'             => $plan->installment_amount,
            'PrimaryCallbackUrl' => config('services.hubtel.plan_callback_url'),
            'Description'        => "Installment for {$plan->investment_name}",
            'ClientReference'    => $clientRef,
        ];

        Log::info('chargePlan — sending Hubtel request', [
            'plan_id'    => $plan->id,
            'client_id'  => $plan->client_id,
            'client'     => $client->client_name,
            'amount'     => $plan->installment_amount,
            'channel'    => $channel,
            'ref'        => $clientRef,
            'pos_id'     => $this->posSalesId,
            'payload'    => $hubtelPayload,
        ]);

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post(
                "https://rmp.hubtel.com/merchantaccount/merchants/{$this->posSalesId}/receive/mobilemoney",
                $hubtelPayload
            );

            $data         = $response->json();
            $responseCode = $data['responseCode'] ?? $data['ResponseCode'] ?? 'n/a';

            Log::info('chargePlan — Hubtel raw response', [
                'plan_id'       => $plan->id,
                'ref'           => $clientRef,
                'http_status'   => $response->status(),
                'response_code' => $responseCode,
                'message'       => $data['message'] ?? $data['Message'] ?? 'n/a',
                'full_body'     => $data,
            ]);

            // 0001 = accepted/queued by Hubtel (async); callback will confirm final status
            if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                return ['success' => true, 'reference' => $clientRef];
            }

            $transaction->update(['status' => 'failed']);
            Log::error('chargePlan — Hubtel rejected charge', [
                'plan_id'       => $plan->id,
                'ref'           => $clientRef,
                'response_code' => $responseCode,
                'message'       => $data['message'] ?? $data['Message'] ?? 'Hubtel charge failed.',
            ]);
            return ['success' => false, 'message' => $data['message'] ?? $data['Message'] ?? 'Hubtel charge failed.'];

        } catch (\Exception $e) {
            $transaction->update(['status' => 'failed']);
            Log::error('chargePlan — HTTP exception', [
                'plan_id' => $plan->id,
                'ref'     => $clientRef,
                'error'   => $e->getMessage(),
            ]);
            return ['success' => false, 'message' => 'Could not connect to Hubtel: ' . $e->getMessage()];
        }
    }

    private function calculateNextDate(string $planType, $startDate = null)
    {
        $date = $startDate ? Carbon::parse($startDate) : now();

        return match (strtolower($planType)) {
            'daily'   => $date->addDay()->toDateString(),
            'weekly'  => $date->addWeek()->toDateString(),
            'monthly' => $date->addMonth()->toDateString(),
            'yearly'  => $date->addYear()->toDateString(),
            default   => $date->addDay()->toDateString(),
        };
    }

    private function calculateSinglePeriodStats(string $period)
    {
        $now = now();

        switch ($period) {
            case 'day':
                $currentRange = [$now->copy()->startOfDay(), $now->copy()->endOfDay()];
                $prevRange    = [$now->copy()->subDay()->startOfDay(), $now->copy()->subDay()->endOfDay()];
                break;
            case 'week':
                $currentRange = [$now->copy()->startOfWeek(), $now->copy()->endOfWeek()];
                $prevRange    = [$now->copy()->subWeek()->startOfWeek(), $now->copy()->subWeek()->endOfWeek()];
                break;
            case 'month':
                $currentRange = [$now->copy()->startOfMonth(), $now->copy()->endOfMonth()];
                $prevRange    = [$now->copy()->subMonth()->startOfMonth(), $now->copy()->subMonth()->endOfMonth()];
                break;
            case 'year':
                $currentRange = [$now->copy()->startOfYear(), $now->copy()->endOfYear()];
                $prevRange    = [$now->copy()->subYear()->startOfYear(), $now->copy()->subYear()->endOfYear()];
                break;
        }

        $currentAmount = PlanTransactionsModel::where('status', 'success')
            ->whereBetween('created_at', $currentRange)
            ->sum('amount_paid');

        $prevAmount = PlanTransactionsModel::where('status', 'success')
            ->whereBetween('created_at', $prevRange)
            ->sum('amount_paid');

        $growth = 0;
        if ($prevAmount > 0) {
            $growth = (($currentAmount - $prevAmount) / $prevAmount) * 100;
        } elseif ($currentAmount > 0) {
            $growth = 100;
        }

        return [
            'amount' => 'GHS ' . number_format($currentAmount, 2),
            'growth' => ($growth >= 0 ? '+' : '') . round($growth) . '%',
        ];
    }

    public function getTransactionReport()
    {
        $plans = PlanModel::with(['client'])
            ->withSum(['transactions' => fn($q) => $q->where('status', 'success')], 'amount_paid')
            ->get();

        $formattedTransactions = $plans->map(function ($plan) {
            $paid  = (float) ($plan->transactions_sum_amount_paid ?: 0);
            $total = (float) $plan->goal_amount;

            return [
                'id'        => (string) $plan->id,
                'reference' => 'SRV-' . str_pad($plan->id, 6, '0', STR_PAD_LEFT),
                'name'      => $plan->client->client_name ?? 'Unknown',
                'policy'    => $plan->investment_name,
                'phone'     => $plan->client->phone_number ?? 'N/A',
                'paid'      => $paid,
                'remaining' => max(0, $total - $paid),
                'total'     => $total,
                'date'      => $plan->updated_at->format('Y-m-d'),
                'nextDate'  => $plan->status === 'completed' ? 'Finished' : ($plan->next_deduction_date ?: 'N/A'),
                'status'    => ucfirst($plan->status),
                'progress'  => $total > 0 ? round($paid / $total, 2) : 0,
            ];
        });

        $allStats = [
            'Day'   => $this->calculateSinglePeriodStats('day'),
            'Week'  => $this->calculateSinglePeriodStats('week'),
            'Month' => $this->calculateSinglePeriodStats('month'),
            'Year'  => $this->calculateSinglePeriodStats('year'),
        ];

        return response()->json([
            'transactions' => $formattedTransactions,
            'stats'        => $allStats,
        ]);
    }

    public function manualDebitPlan(Request $request)
    {
        Log::info('manualDebitPlan called', [
            'plan_id'           => $request->plan_id,
            'amount'            => $request->amount,
            'next_payment_date' => $request->next_payment_date,
        ]);

        $validated = $request->validate([
            'plan_id'           => ['required', Rule::exists(PlanModel::class, 'id')],
            'amount'            => 'required|numeric|min:1',
            'next_payment_date' => 'required|date|after:today',
        ]);

        try {
            $plan   = PlanModel::with('client')->findOrFail((int) $validated['plan_id']);
            $client = $plan->client;

            if (!$client) {
                return response()->json(['success' => false, 'message' => 'Client record not found.'], 404);
            }

            if (!in_array($client->status, ['approved', 'active'])) {
                return response()->json([
                    'success' => false,
                    'message' => "Client '{$client->client_name}' must be approved before charging.",
                ], 422);
            }

            $clientRef   = Str::upper(Str::random(15));
            $transaction = PlanTransactionsModel::create([
                'client_id'   => $plan->client_id,
                'plan_id'     => $plan->id,
                'amount_paid' => $validated['amount'],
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
                        'Amount'             => $validated['amount'],
                        'PrimaryCallbackUrl' => config('services.hubtel.plan_callback_url'),
                        'Description'        => "Manual debit for plan #{$plan->id} ({$plan->investment_name})",
                        'ClientReference'    => $clientRef,
                    ]
                );

                $data         = $response->json();
                $responseCode = $data['responseCode'] ?? $data['ResponseCode'] ?? '';

                // 0001 = accepted/queued by Hubtel (async); callback will confirm final status
                if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                    $plan->update(['next_deduction_date' => $validated['next_payment_date']]);

                    return response()->json([
                        'success'   => true,
                        'message'   => 'Manual debit initiated. Next payment date updated.',
                        'reference' => $clientRef,
                    ]);
                }

                $transaction->update(['status' => 'failed']);

                return response()->json([
                    'success'     => false,
                    'message'     => $data['message'] ?? 'Hubtel charge failed.',
                    'hubtel_code' => $data['responseCode'] ?? null,
                ], 400);

            } catch (\Exception $e) {
                $transaction->update(['status' => 'failed']);

                return response()->json([
                    'success' => false,
                    'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
                ], 500);
            }

        } catch (ModelNotFoundException $e) {
            Log::error('manualDebitPlan: plan not found', [
                'plan_id' => $validated['plan_id'],
                'error'   => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => "Plan with ID {$validated['plan_id']} was not found.",
            ], 404);
        }
    }

    public function cancelPlan($planId)
    {
        try {
            $plan = PlanModel::findOrFail((int) $planId);

            if ($plan->status === 'cancelled') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'This plan is already cancelled.',
                ], 400);
            }

            $plan->update([
                'status'              => 'cancelled',
                'next_deduction_date' => null,
            ]);

            return response()->json([
                'status'  => 'success',
                'message' => 'Plan cancelled successfully.',
                'data'    => [
                    'id'         => $plan->id,
                    'new_status' => $plan->status,
                ],
            ]);

        } catch (ModelNotFoundException) {
            return response()->json(['status' => 'error', 'message' => 'Plan not found.'], 404);
        } catch (\Exception $e) {
            return response()->json(['status' => 'error', 'message' => 'Server error: ' . $e->getMessage()], 500);
        }
    }

    public function getPlanDetailsWithStats($planId)
    {
        try {
            $plan = PlanModel::with('client')->findOrFail($planId);

            $today     = [now()->startOfDay(), now()->endOfDay()];
            $thisWeek  = [now()->startOfWeek(), now()->endOfWeek()];
            $thisMonth = [now()->startOfMonth(), now()->endOfMonth()];

            $successQuery = PlanTransactionsModel::where('plan_id', $planId)
                ->where('status', 'success');

            $stats = [
                'daily_total'   => (float) $successQuery->clone()->whereBetween('created_at', $today)->sum('amount_paid'),
                'weekly_total'  => (float) $successQuery->clone()->whereBetween('created_at', $thisWeek)->sum('amount_paid'),
                'monthly_total' => (float) $successQuery->clone()->whereBetween('created_at', $thisMonth)->sum('amount_paid'),
                'total_to_date' => (float) $successQuery->clone()->sum('amount_paid'),
            ];

            $history = PlanTransactionsModel::where('plan_id', $planId)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'plan'    => [
                    'id'          => $plan->id,
                    'name'        => $plan->investment_name,
                    'goal'        => (float) $plan->goal_amount,
                    'installment' => (float) $plan->installment_amount,
                    'plan_type'   => $plan->plan_type,
                    'status'      => $plan->status,
                ],
                'period_stats' => $stats,
                'history'      => $history->map(function ($item) {
                    return [
                        'id'        => $item->id,
                        'amount'    => $item->amount_paid,
                        'status'    => $item->status,
                        'reference' => $item->reference,
                        'date'      => $item->created_at->format('jS M, Y'),
                    ];
                }),
            ]);

        } catch (\Exception) {
            return response()->json(['success' => false, 'message' => 'Plan not found'], 404);
        }
    }
}
