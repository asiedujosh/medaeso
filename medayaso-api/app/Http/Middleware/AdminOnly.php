<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        $adminId = $request->input('admin_id');

        if (!$adminId) {
            return response()->json([
                'success' => false,
                'message' => 'Admin ID is required for this action.',
            ], 403);
        }

        $user = User::find($adminId);

        if (!$user || (int) $user->role !== 1) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. This action requires System Admin privileges.',
            ], 403);
        }

        return $next($request);
    }
}
