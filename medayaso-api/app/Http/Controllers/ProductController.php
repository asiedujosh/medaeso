<?php

namespace App\Http\Controllers;

use App\Models\InitiateClientModel;
use App\Models\ProductModel;
use App\Models\ProductTransactionModel;
use App\Models\ProductTransactionDetailsModel;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Carbon\Carbon;
use Illuminate\Support\Facades\Validator;

class ProductController extends Controller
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

    public function index()
    {
        $products = ProductModel::all();
        return response()->json([
            'success' => true,
            'data'    => $products,
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'product_name' => 'required|string|max:255',
            'price'        => 'required|string',
            'category'     => 'required|string',
            'description'  => 'required|string',
            'image'        => 'required|image|mimes:jpeg,png,jpg,webp|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        $imagePath = $request->file('image')->store('products', 'public');

        $product = ProductModel::create([
            'product_name' => $request->product_name,
            'price'        => $request->price,
            'hp_price'     => $request->hp_price,
            'category'     => $request->category,
            'description'  => $request->description,
            'image'        => $imagePath,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully',
            'data'    => $product,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $product = ProductModel::find($id);

        if (!$product) {
            return response()->json(['success' => false, 'message' => 'Product not found'], 404);
        }

        $validator = Validator::make($request->all(), [
            'product_name' => 'sometimes|required|string',
            'price'        => 'sometimes|required|string',
            'hp_price'     => 'sometimes|required|string',
            'category'     => 'sometimes|required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        if ($request->hasFile('image')) {
            Storage::disk('public')->delete($product->image);
            $product->image = $request->file('image')->store('products', 'public');
        }

        $product->update($request->except('image'));
        $product->save();

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully',
            'data'    => $product,
        ]);
    }

    public function destroy($id)
    {
        $product = ProductModel::find($id);

        if (!$product) {
            return response()->json(['success' => false, 'message' => 'Product not found'], 404);
        }

        Storage::disk('public')->delete($product->image);
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully',
        ]);
    }

    public function start_product_transaction(Request $request)
    {
        $validated = $request->validate([
            'client_id'           => 'required|exists:initiate_client_models,id',
            'product_id'          => 'required|exists:product_models,id',
            'product_amount'      => 'required|numeric|min:0',
            'charges'             => 'required|numeric|min:0',
            'goal_amount'         => 'required|numeric|min:0',
            'installment_amount'  => 'nullable|numeric|min:0',
            'duration'            => 'nullable|string',
            'plan_type'           => 'nullable|string|in:daily,weekly,monthly,yearly',
            'transaction_type'    => 'required|string',
            'status'              => 'sometimes|string|in:active,inactive,pending',
        ]);

        return DB::transaction(function () use ($validated) {
            $transactionPlan = ProductTransactionModel::updateOrCreate(
                [
                    'client_id'  => $validated['client_id'],
                    'product_id' => $validated['product_id'],
                    'status'     => 'active',
                ],
                [
                    'product_amount'      => $validated['product_amount'],
                    'charges'             => $validated['charges'],
                    'goal_amount'         => $validated['goal_amount'],
                    'installment_amount'  => $validated['installment_amount'],
                    'duration'            => $validated['duration'],
                    'plan_type'           => $validated['plan_type'],
                    'transaction_type'    => $validated['transaction_type'],
                    'next_deduction_date' => $this->calculateNextDate($validated['plan_type']),
                    'status'              => $validated['status'] ?? 'active',
                ]
            );

            $result = $this->chargeProduct($transactionPlan);

            if (!$result['success']) {
                return response()->json([
                    'success'         => false,
                    'message'         => $result['message'],
                    'hubtel_code'     => $result['hubtel_code'] ?? null,
                    'hubtel_response' => $result['hubtel_response'] ?? null,
                ], 400);
            }

            return response()->json([
                'success'   => true,
                'message'   => 'Product plan started and MoMo deduction initiated.',
                'plan'      => $transactionPlan,
                'reference' => $result['reference'],
            ], 201);
        });
    }

    public function cancel_transaction($id)
    {
        try {
            $transaction = ProductTransactionModel::findOrFail($id);

            if ($transaction->status === 'cancelled') {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'This plan is already cancelled.',
                ], 400);
            }

            $transaction->update([
                'status'       => 'cancelled',
                'cancelled_at' => now(),
            ]);

            return response()->json([
                'status'  => 'success',
                'message' => 'Plan cancelled successfully.',
                'data'    => [
                    'id'         => $transaction->id,
                    'new_status' => $transaction->status,
                ],
            ]);

        } catch (ModelNotFoundException) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Transaction not found.',
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Server error: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function getProductPlanDetails($id)
    {
        try {
            $plan        = ProductTransactionModel::findOrFail($id);
            $planClient  = InitiateClientModel::find($plan->client_id);
            $planProduct = ProductModel::find($plan->product_id);

            $today     = [now()->startOfDay(), now()->endOfDay()];
            $thisWeek  = [now()->startOfWeek(), now()->endOfWeek()];
            $thisMonth = [now()->startOfMonth(), now()->endOfMonth()];

            $successQuery = ProductTransactionDetailsModel::where('product_transaction_id', $id)
                ->where('status', 'success');

            $stats = [
                'daily_total'   => (float) $successQuery->clone()->whereBetween('created_at', $today)->sum('amount_paid'),
                'weekly_total'  => (float) $successQuery->clone()->whereBetween('created_at', $thisWeek)->sum('amount_paid'),
                'monthly_total' => (float) $successQuery->clone()->whereBetween('created_at', $thisMonth)->sum('amount_paid'),
                'total_paid'    => (float) $successQuery->clone()->sum('amount_paid'),
            ];

            $history = ProductTransactionDetailsModel::where('product_transaction_id', $id)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'success'      => true,
                'plan_summary' => [
                    'id'          => $plan->id,
                    'client'      => $planClient->client_name ?? 'Unknown',
                    'product'     => $planProduct->product_name ?? 'Unknown',
                    'goal_amount' => (float) $plan->goal_amount,
                    'remaining'   => max(0, (float) $plan->goal_amount - $stats['total_paid']),
                    'status'      => ucfirst($plan->status),
                    'plan_type'   => $plan->plan_type,
                    'next_date'   => $plan->next_deduction_date ?? 'N/A',
                ],
                'period_stats' => $stats,
                'history'      => $history->map(function ($item) {
                    return [
                        'id'        => $item->id,
                        'amount'    => $item->amount_paid,
                        'status'    => ucfirst($item->status),
                        'reference' => $item->reference,
                        'date'      => $item->created_at->format('M d, Y h:i A'),
                    ];
                }),
            ]);

        } catch (ModelNotFoundException) {
            return response()->json(['success' => false, 'message' => 'Product plan not found.'], 404);
        }
    }

    public function swap_product_transaction(Request $request, $id)
    {
        $validated = $request->validate([
            'new_product_id' => 'required|exists:product_models,id',
            'product_amount' => 'required',
            'goal_amount'    => 'required',
        ]);

        return DB::transaction(function () use ($validated, $id) {
            $transaction = ProductTransactionModel::findOrFail($id);

            $totalPaid = ProductTransactionDetailsModel::where('product_transaction_id', $id)
                ->where('status', 'success')
                ->sum('amount_paid');

            $isCompleted = $totalPaid >= $validated['goal_amount'];
            $newStatus   = $isCompleted ? 'completed' : 'active';

            $transaction->update([
                'product_id'          => $validated['new_product_id'],
                'product_amount'      => $validated['product_amount'],
                'goal_amount'         => $validated['goal_amount'],
                'status'              => $newStatus,
                'next_deduction_date' => $isCompleted ? null : $transaction->next_deduction_date,
            ]);

            return response()->json([
                'success' => true,
                'message' => $isCompleted
                    ? 'Product swapped. New total covered by previous payments. Status: COMPLETED.'
                    : 'Product swapped. Installment plan continues for the new balance.',
                'data'    => [
                    'transaction_id'    => $transaction->id,
                    'total_paid'        => $totalPaid,
                    'new_goal'          => $transaction->goal_amount,
                    'remaining_balance' => max(0, $transaction->goal_amount - $totalPaid),
                    'status'            => $transaction->status,
                    'plan_type'         => $transaction->plan_type,
                ],
            ]);
        });
    }

    public function manualDebitProduct(Request $request)
    {
        Log::info('manualDebitProduct called', [
            'product_transaction_id' => $request->product_transaction_id,
            'amount'                 => $request->amount,
            'next_payment_date'      => $request->next_payment_date,
        ]);

        $validated = $request->validate([
            'product_transaction_id' => ['required', Rule::exists(ProductTransactionModel::class, 'id')],
            'amount'                 => 'required|numeric|min:1',
            'next_payment_date'      => 'required|date|after:today',
        ]);

        try {
            $transaction = ProductTransactionModel::with('client')
                ->findOrFail((int) $validated['product_transaction_id']);
        } catch (\Exception $e) {
            Log::error('manualDebitProduct: transaction not found', [
                'product_transaction_id' => $validated['product_transaction_id'],
                'error'                  => $e->getMessage(),
            ]);
            return response()->json([
                'success' => false,
                'message' => "Product transaction with ID {$validated['product_transaction_id']} was not found.",
            ], 404);
        }

        $client = $transaction->client;

        if (!$client) {
            return response()->json(['success' => false, 'message' => 'Client record not found.'], 404);
        }

        if (!in_array($client->status, ['approved', 'active'])) {
            return response()->json([
                'success' => false,
                'message' => "Client '{$client->client_name}' must be approved before charging.",
            ], 422);
        }

        $clientRef = Str::upper(Str::random(15));

        $detail = ProductTransactionDetailsModel::create([
            'product_transaction_id' => $transaction->id,
            'client_id'              => $transaction->client_id,
            'amount_paid'            => $validated['amount'],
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
                    'Amount'             => $validated['amount'],
                    'PrimaryCallbackUrl' => url('/api/callbacks/hubtel/product'),
                    'Description'        => "Manual debit for product plan #{$transaction->id}",
                    'ClientReference'    => $clientRef,
                ]
            );

            $data         = $response->json();
            $responseCode = $data['ResponseCode'] ?? $data['responseCode'] ?? '';

            if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                $transaction->update(['next_deduction_date' => $validated['next_payment_date']]);

                return response()->json([
                    'success'   => true,
                    'message'   => 'Manual debit initiated. Next payment date updated.',
                    'reference' => $clientRef,
                ]);
            }

            $detail->update(['status' => 'failed']);

            return response()->json([
                'success'     => false,
                'message'     => $data['Message'] ?? $data['message'] ?? 'Hubtel charge failed.',
                'hubtel_code' => $responseCode,
            ], 400);

        } catch (\Exception $e) {
            $detail->update(['status' => 'failed']);

            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function manualTriggerProductDeductions()
    {
        $dueTransactions = ProductTransactionModel::where('status', 'active')
            ->whereDate('next_deduction_date', '<=', now()->toDateString())
            ->get();

        if ($dueTransactions->isEmpty()) {
            return response()->json(['message' => 'No active product plans are currently due today.']);
        }

        $results = [];
        foreach ($dueTransactions as $transaction) {
            $totalPaid = ProductTransactionDetailsModel::where('product_transaction_id', $transaction->id)
                ->where('status', 'success')
                ->sum('amount_paid');

            if ($totalPaid >= $transaction->goal_amount) {
                $transaction->update(['status' => 'completed', 'next_deduction_date' => null]);
                continue;
            }

            $result  = $this->chargeProduct($transaction);
            $oldDate = $transaction->next_deduction_date;

            if ($result['success']) {
                $newDate = $this->calculateNextDate($transaction->plan_type, $oldDate);
                $transaction->update(['next_deduction_date' => $newDate]);
            } else {
                $newDate = $oldDate;
            }

            $results[] = [
                'client'            => $transaction->client->client_name ?? 'Unknown',
                'product'           => $transaction->product->product_name ?? 'Unknown',
                'charge_status'     => $result['success'] ? 'initiated' : 'failed',
                'charge_message'    => $result['message'] ?? null,
                'previous_due_date' => $oldDate,
                'new_next_date'     => $newDate,
            ];
        }

        return response()->json([
            'message'   => 'Product deduction cycle completed.',
            'processed' => count($results),
            'results'   => $results,
        ]);
    }

    public function getProductTransactionReport()
    {
        $product_transactions = ProductTransactionModel::get();

        $paidSums = ProductTransactionDetailsModel::where('status', 'success')
            ->selectRaw('product_transaction_id, SUM(amount_paid) as total_paid')
            ->groupBy('product_transaction_id')
            ->pluck('total_paid', 'product_transaction_id');

        $clients  = InitiateClientModel::whereIn('id', $product_transactions->pluck('client_id')->unique())->get()->keyBy('id');
        $products = ProductModel::whereIn('id', $product_transactions->pluck('product_id')->unique())->get()->keyBy('id');

        $formattedTransactions = $product_transactions->map(function ($product_transaction) use ($clients, $products, $paidSums) {
            $paid    = (float) ($paidSums->get($product_transaction->id) ?? 0);
            $total   = (float) $product_transaction->goal_amount;
            $client  = $clients->get($product_transaction->client_id);
            $product = $products->get($product_transaction->product_id);

            return [
                'id'        => (string) $product_transaction->id,
                'reference' => 'PRD-' . str_pad($product_transaction->id, 6, '0', STR_PAD_LEFT),
                'name'      => $client->client_name ?? 'Unknown',
                'product'   => $product->product_name ?? 'Unknown',
                'phone'     => $client->phone_number ?? 'N/A',
                'paid'      => $paid,
                'remaining' => max(0, $total - $paid),
                'total'     => $total,
                'date'      => $product_transaction->updated_at->format('Y-m-d'),
                'nextDate'  => $product_transaction->status === 'completed' ? 'Finished' : ($product_transaction->next_deduction_date ?: 'N/A'),
                'status'    => ucfirst($product_transaction->status),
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

    private function chargeProduct(ProductTransactionModel $plan): array
    {
        $client = InitiateClientModel::find($plan->client_id);

        if (!$client) {
            return ['success' => false, 'message' => "No client record found for ID {$plan->client_id}."];
        }

        if (!in_array($client->status, ['approved', 'active'])) {
            return ['success' => false, 'message' => "Client '{$client->client_name}' pre-approval status is '{$client->status}' — must be 'approved' before charging."];
        }

        $clientRef = Str::upper(Str::random(15));

        $detail = ProductTransactionDetailsModel::create([
            'product_transaction_id' => $plan->id,
            'client_id'              => $plan->client_id,
            'amount_paid'            => $plan->installment_amount ?? $plan->goal_amount,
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
            ])->timeout(30)->post("https://rmp.hubtel.com/merchantaccount/merchants/{$this->posSalesId}/receive/mobilemoney", [
                "CustomerName"       => $client->client_name,
                "CustomerMsisdn"     => $client->formatted_number,
                "Channel"            => $channel,
                "Amount"             => $detail->amount_paid,
                "PrimaryCallbackUrl" => url('/api/callbacks/hubtel/product'),
                "Description"        => "Installment for product plan #{$plan->id}",
                "ClientReference"    => $clientRef,
            ]);

            $data = $response->json();

            $responseCode = $data['ResponseCode'] ?? $data['responseCode'] ?? '';

            if ($response->successful() && in_array($responseCode, ['0000', '0001', '2000'])) {
                return ['success' => true, 'reference' => $clientRef];
            }

            $detail->update(['status' => 'failed']);
            return [
                'success'         => false,
                'message'         => $data['Message'] ?? $data['message'] ?? 'Hubtel charge failed.',
                'hubtel_code'     => $responseCode,
                'hubtel_response' => $data,
            ];

        } catch (\Exception $e) {
            $detail->update(['status' => 'failed']);
            return ['success' => false, 'message' => 'Could not connect to Hubtel: ' . $e->getMessage()];
        }
    }

    private function calculateNextDate(?string $planType, $startDate = null): ?string
    {
        if (!$planType) return null;

        $date = $startDate ? Carbon::parse($startDate) : Carbon::now();

        return match (strtolower($planType)) {
            'daily'   => $date->addDay()->toDateString(),
            'weekly'  => $date->addWeek()->toDateString(),
            'monthly' => $date->addMonth()->toDateString(),
            'yearly'  => $date->addYear()->toDateString(),
            default   => null,
        };
    }

    private function calculateSinglePeriodStats(string $period): array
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
            default:
                $currentRange = [$now->copy()->startOfYear(), $now->copy()->endOfYear()];
                $prevRange    = [$now->copy()->subYear()->startOfYear(), $now->copy()->subYear()->endOfYear()];
                break;
        }

        $currentAmount = ProductTransactionDetailsModel::where('status', 'success')
            ->whereBetween('created_at', $currentRange)
            ->sum('amount_paid');

        $prevAmount = ProductTransactionDetailsModel::where('status', 'success')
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
}
