<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SystemController extends Controller
{
    /**
     * POST /api/system/reset
     * Protected by admin.only middleware.
     */
    public function resetSystem(Request $request)
    {
        $adminId = (int) $request->input('admin_id');

        Log::warning("System reset initiated by admin user #{$adminId}.");

        // ── Step A: Backup ────────────────────────────────────────────────────────
        try {
            $backupPath = $this->backupDatabase();
            Log::info("Pre-reset backup saved: {$backupPath}");
        } catch (\Throwable $e) {
            Log::error("Backup failed before reset: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Backup failed. Reset aborted to protect data: ' . $e->getMessage(),
            ], 500);
        }

        // ── Step B: Wipe ──────────────────────────────────────────────────────────
        try {
            $this->wipeDatabase($adminId);
            Log::warning("System reset complete. Admin #{$adminId} preserved. Backup: {$backupPath}");
        } catch (\Throwable $e) {
            Log::error("Wipe failed mid-reset: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Reset failed during wipe: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success'      => true,
            'message'      => 'System reset complete. All data wiped. Products and categories preserved.',
            'backup_saved' => $backupPath,
        ]);
    }

    // ─── Private helpers ──────────────────────────────────────────────────────────

    private function backupDatabase(): string
    {
        $dir = storage_path('app/backups');

        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $timestamp = now()->format('Y-m-d_H-i-s');
        $path      = "{$dir}/backup_{$timestamp}.json";

        $tables = [
            'users',
            'initiate_client_models',
            'plan_models',
            'plan_transactions_models',
            'product_transaction_models',
            'product_transaction_details_models',
            'product_models',
            'category_models',
            'personal_access_tokens',
        ];

        $backup = ['generated_at' => now()->toIso8601String()];

        foreach ($tables as $table) {
            try {
                $backup[$table] = DB::table($table)->get()->toArray();
            } catch (\Throwable) {
                $backup[$table] = [];
            }
        }

        file_put_contents($path, json_encode($backup, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        return $path;
    }

    private function wipeDatabase(int $adminId): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        try {
            // Transaction detail records first (leaf nodes in FK chain)
            DB::table('product_transaction_details_models')->truncate();
            DB::table('plan_transactions_models')->truncate();

            // Transaction plan records
            DB::table('product_transaction_models')->truncate();
            DB::table('plan_models')->truncate();

            // Client (customer) records
            DB::table('initiate_client_models')->truncate();

            // Revoke all tokens except the admin's active session
            DB::table('personal_access_tokens')
                ->where('tokenable_type', 'App\\Models\\User')
                ->where('tokenable_id', '!=', $adminId)
                ->delete();

            // Delete all staff/other admin accounts except the resetting admin
            DB::table('users')
                ->where('id', '!=', $adminId)
                ->delete();

            // Clear queued jobs
            DB::table('jobs')->truncate();

        } finally {
            DB::statement('SET FOREIGN_KEY_CHECKS=1;');
        }
    }
}
