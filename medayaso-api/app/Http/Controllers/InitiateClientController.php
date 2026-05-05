<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\InitiateClientModel;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Validator;

class InitiateClientController extends Controller
{
    protected $posSalesId;
    protected $authHeader;

    public function __construct()
    {
        $this->posSalesId = config('services.hubtel.pos_sales_id');
        $username = config('services.hubtel.secret');
        $password = config('services.hubtel.key');
        $this->authHeader = 'Basic ' . base64_encode($username . ':' . $password);
    }

    public function initiate(Request $request)
    {
        $validated = $request->validate([
            'user_id'     => 'required|string',
            'client_name' => 'required|string',
            'phone'       => 'required|string',
            'network'     => 'required|string|in:mtn,vodafone,telecel',
        ]);

        $clientRef = Str::random(15);
        $formattedNumber = '233' . ltrim(str_replace('233', '', $validated['phone']), '0');
        $channel = strtolower($validated['network']) === 'mtn'
            ? 'mtn-gh-direct-debit'
            : 'vodafone-gh-direct-debit';

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post("https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/initiate", [
                "clientReferenceId" => $clientRef,
                "customerMsisdn"    => $formattedNumber,
                "channel"           => $channel,
                "callbackUrl"       => config('services.hubtel.callback_url'),
            ]);

            $data = $response->json();

            if ($response->successful() && ($data['responseCode'] ?? '') == "2000") {
                $verificationType = $data['data']['verificationType'] ?? 'OTP';
                $status = strtoupper($verificationType) === 'USSD' ? 'pending_ussd' : 'pending_otp';

                InitiateClientModel::create([
                    'user_id'               => $validated['user_id'],
                    'client_name'           => $validated['client_name'],
                    'phone_number'          => $validated['phone'],
                    'formatted_number'      => $formattedNumber,
                    'network'               => $validated['network'],
                    'client_reference_id'   => $clientRef,
                    'hubtel_preapproval_id' => $data['data']['hubtelPreApprovalId'],
                    'status'                => $status,
                    'verification_type'     => $verificationType,
                    'otp_prefix'            => $data['data']['otpPrefix'] ?? null,
                ]);

                return response()->json([
                    'success' => true,
                    'message' => $data['message'],
                    'data'    => [
                        'hubtelPreApprovalId' => $data['data']['hubtelPreApprovalId'],
                        'clientReferenceId'   => $data['data']['clientReferenceId'],
                        'verificationType'    => $verificationType,
                        'otpPrefix'           => $data['data']['otpPrefix'] ?? null,
                    ]
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => $data['message'] ?? 'Hubtel initiation failed.',
            ], 400);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function verify(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'phone'     => 'required|string',
            'otp_input' => 'required|string|size:4',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors'  => $validator->errors(),
            ], 422);
        }

        $record = InitiateClientModel::where('phone_number', $request->phone)
                    ->where('status', 'pending_otp')
                    ->latest()
                    ->first();

        if (!$record) {
            return response()->json([
                'success' => false,
                'message' => 'No pending OTP request found for this number.',
            ], 404);
        }

        $fullOtpCode = $record->otp_prefix . '-' . $request->otp_input;

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post("https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/verifyotp", [
                "customerMsisdn"      => $record->formatted_number,
                "hubtelPreApprovalId" => $record->hubtel_preapproval_id,
                "clientReferenceId"   => $record->client_reference_id,
                "otpCode"             => $fullOtpCode,
            ]);

            $data = $response->json();

            if ($response->successful() && in_array($data['responseCode'] ?? '', ['0000', '2000'])) {
                $record->update([
                    'status'      => 'approved',
                    'verified_at' => now(),
                ]);

                return response()->json([
                    'success'        => true,
                    'message'        => 'Authorization successful!',
                    'hubtel_message' => $data['message'] ?? 'OTP verified',
                ]);
            }

            return response()->json([
                'success'     => false,
                'message'     => $data['message'] ?? 'OTP verification failed',
                'hubtel_code' => $data['responseCode'] ?? 'ERROR',
            ], 400);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function verify_status(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'phone' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors'  => $validator->errors(),
            ], 422);
        }

        $record = InitiateClientModel::where('phone_number', $request->phone)
                    ->latest()
                    ->first();

        if (!$record) {
            return response()->json([
                'success' => false,
                'message' => 'No pre-approval record found for this number.',
            ], 404);
        }

        if ($record->status === 'active' || $record->status === 'approved') {
            return response()->json([
                'success' => true,
                'status'  => $record->status,
                'message' => 'Client has been successfully authorized!',
                'data'    => [
                    'client_name'  => $record->client_name,
                    'verified_at'  => $record->verified_at,
                    'reference_id' => $record->client_reference_id,
                ]
            ]);
        }

        $message = 'Authorization is still pending. Please ensure you have confirmed on your phone.';
        if ($record->status === 'deactivated') {
            $message = 'This pre-approval has been revoked or deactivated.';
        }

        return response()->json([
            'success' => false,
            'status'  => $record->status,
            'message' => $message,
        ]);
    }

    public function get_all_users()
    {
        $records = InitiateClientModel::with('user')->latest()->get();

        $data = $records->map(function ($record) {
            return [
                'id'                => $record->id,
                'client_name'       => $record->client_name,
                'client_phone'      => $record->phone_number,
                'network'           => $record->network,
                'status'            => $record->status,
                'verification_type' => $record->verification_type,
                'date_created'      => $record->created_at->format('jS M, Y'),
                'added_by'          => $record->user ? $record->user->user_name : 'System/Deleted User',
            ];
        });

        return response()->json([
            'success' => true,
            'data'    => $data,
        ]);
    }

    public function deactivate_user($id)
    {
        $client = InitiateClientModel::find($id);

        if (!$client) {
            return response()->json([
                'success' => false,
                'message' => 'Client record not found in database.',
            ], 404);
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->get("https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/{$client->formatted_number}/cancel");

            $data = $response->json();

            if ($response->successful() && ($data['responseCode'] ?? '') == "2000") {
                $client->update(['status' => 'deactivated']);

                return response()->json([
                    'success'        => true,
                    'message'        => 'Pre-approval revoked successfully.',
                    'hubtel_message' => $data['message'],
                ]);
            }

            return response()->json([
                'success'    => false,
                'message'    => $data['message'] ?? 'Hubtel could not cancel this pre-approval.',
                'error_code' => $data['responseCode'] ?? 'UNKNOWN',
            ], 400);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function reactivate_user($id)
    {
        $client = InitiateClientModel::find($id);

        if (!$client) {
            return response()->json([
                'success' => false,
                'message' => 'Client not found.',
            ], 404);
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post("https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/reactivate", [
                "customerMsisdn" => $client->formatted_number,
                "callbackUrl"    => config('services.hubtel.callback_url'),
            ]);

            $data = $response->json();

            if ($response->successful() && ($data['responseCode'] ?? '') == "2000") {
                $client->update([
                    'status'                => 'pending_otp',
                    'hubtel_preapproval_id' => $data['data']['hubtelPreApprovalId'],
                    'client_reference_id'   => $data['data']['clientReferenceId'],
                    'verification_type'     => $data['data']['verificationType'],
                    'otp_prefix'            => $data['data']['otpPrefix'] ?? null,
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Reactivation initiated. OTP required.',
                    'data'    => [
                        'hubtelPreApprovalId' => $data['data']['hubtelPreApprovalId'],
                        'clientReferenceId'   => $data['data']['clientReferenceId'],
                        'verificationType'    => $data['data']['verificationType'],
                        'otpPrefix'           => $data['data']['otpPrefix'] ?? null,
                    ]
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => $data['message'] ?? 'Hubtel reactivation failed.',
            ], 400);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function cancelAndReactivate(Request $request)
    {
        $validated = $request->validate([
            'msisdn'      => 'required|string',
            'client_name' => 'required|string',
            'network'     => 'required|string|in:mtn,vodafone,telecel',
            'user_id'     => 'required|string',
        ]);

        $raw             = $validated['msisdn'];
        $formattedNumber = '233' . ltrim(str_replace('233', '', $raw), '0');
        $clientRef       = Str::random(15);

        Log::info('cancelAndReactivate — initiated', [
            'msisdn'      => $formattedNumber,
            'client_name' => $validated['client_name'],
        ]);

        // ── Step A: Cancel existing Hubtel preapproval (non-fatal) ───────────────
        try {
            $cancelResp = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->get(
                "https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/{$formattedNumber}/cancel"
            );
            Log::info('cancelAndReactivate — cancel step', [
                'msisdn'      => $formattedNumber,
                'status_code' => $cancelResp->status(),
                'body'        => $cancelResp->json(),
            ]);
        } catch (\Exception $e) {
            Log::warning('cancelAndReactivate — cancel failed (non-fatal)', [
                'error' => $e->getMessage(),
            ]);
        }

        // ── Step B: Reactivate with dedicated callback URL ────────────────────────
        try {
            $reactivateResp = Http::withHeaders([
                'Authorization' => $this->authHeader,
                'Content-Type'  => 'application/json',
            ])->timeout(30)->post(
                "https://preapproval.hubtel.com/api/v2/merchant/{$this->posSalesId}/preapproval/reactivate",
                [
                    'customerMsisdn'    => $formattedNumber,
                    'callbackUrl'       => url('/api/hubtel/preapproval-callback'),
                    'clientReferenceId' => $clientRef,
                ]
            );

            $data = $reactivateResp->json();
            Log::info('cancelAndReactivate — reactivate step', [
                'msisdn' => $formattedNumber,
                'body'   => $data,
            ]);

            if ($reactivateResp->successful() && ($data['responseCode'] ?? '') === '2000') {
                $verificationType = $data['data']['verificationType'] ?? 'USSD';
                $otpPrefix        = $data['data']['otpPrefix'] ?? null;
                $dbStatus         = strtoupper($verificationType) === 'OTP' ? 'pending_otp' : 'pending_ussd';

                // Create or update the client record immediately with full form data.
                // For USSD: the Hubtel callback sets status → 'approved'.
                // For OTP: the /verify endpoint sets status → 'approved' after code submission.
                InitiateClientModel::updateOrCreate(
                    ['formatted_number' => $formattedNumber],
                    [
                        'user_id'               => $validated['user_id'],
                        'client_name'           => $validated['client_name'],
                        'phone_number'          => $raw,
                        'formatted_number'      => $formattedNumber,
                        'network'               => $validated['network'],
                        'client_reference_id'   => $data['data']['clientReferenceId'] ?? $clientRef,
                        'hubtel_preapproval_id' => $data['data']['hubtelPreApprovalId'],
                        'status'                => $dbStatus,
                        'verification_type'     => $verificationType,
                        'otp_prefix'            => $otpPrefix,
                    ]
                );

                return response()->json([
                    'success'          => true,
                    'message'          => 'Reactivation initiated.',
                    'phone'            => $raw,
                    'verificationType' => $verificationType,
                    'otpPrefix'        => $otpPrefix,
                ]);
            }

            Log::error('cancelAndReactivate — Hubtel reactivate rejected', [
                'msisdn'       => $formattedNumber,
                'response_code' => $data['responseCode'] ?? 'n/a',
                'message'       => $data['message'] ?? 'n/a',
            ]);

            return response()->json([
                'success' => false,
                'message' => $data['message'] ?? 'Hubtel reactivation failed.',
            ], 400);

        } catch (\Exception $e) {
            Log::error('cancelAndReactivate — exception', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Could not connect to Hubtel: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function checkClientExists($msisdn)
    {
        $formattedNumber = '233' . ltrim(str_replace('233', '', $msisdn), '0');

        $client = InitiateClientModel::where('formatted_number', $formattedNumber)
            ->orWhere('phone_number', $msisdn)
            ->latest()
            ->first();

        $exists = $client && in_array($client->status, ['approved', 'active']);

        Log::info('checkClientExists', [
            'msisdn'  => $formattedNumber,
            'exists'  => $exists,
            'status'  => $client?->status ?? 'not_found',
        ]);

        return response()->json([
            'exists'      => $exists,
            'status'      => $client?->status ?? 'not_found',
            'client_name' => $client?->client_name ?? null,
        ]);
    }

    public function delete_deactivated_user($id)
    {
        $client = InitiateClientModel::find($id);

        if (!$client) {
            return response()->json([
                'success' => false,
                'message' => 'Client record not found.',
            ], 404);
        }

        $client->delete();

        return response()->json([
            'success' => true,
            'message' => 'User record has been permanently deleted.',
        ]);
    }
}
