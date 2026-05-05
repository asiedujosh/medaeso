<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\RoleModel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    /**
     * REGISTER
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'user_name'    => 'required|string|max:255',
            'phone_number' => 'required|string|unique:users,phone_number',
            'password'     => 'required|string|min:6|confirmed',
            'role_code'    => 'required|string', // The code used to identify the role
        ]);

        // 1. Match the role code with the RoleModel table
        $roleEntry = RoleModel::where('code', $validated['role_code'])->first();

        if (!$roleEntry) {
            return response()->json(['message' => 'Invalid role code provided.'], 422);
        }

        // 2. Create the User
        $user = User::create([
            'user_name'    => $validated['user_name'],
            'phone_number' => $validated['phone_number'],
            'password'     => Hash::make($validated['password']),
            'role'         => $roleEntry->id, // Storing the Role ID from your role table
            'status'       => 'active',       // Default status
        ]);

        // 3. Generate Mobile Token
        $token = $user->createToken('mobile_app_token')->plainTextToken;

        return response()->json([
            'message' => 'User registered successfully',
            'user'    => $user,
            'token'   => $token
        ], 201);
    }

    /**
     * LOGIN
     */
    public function login(Request $request)
    {
        $request->validate([
            'phone_number' => 'required|string',
            'password'     => 'required|string',
        ]);

        $user = User::where('phone_number', $request->phone_number)->first();

        // Check password and status
        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        if ($user->status !== 'active') {
            return response()->json(['message' => 'Account is inactive'], 403);
        }

        // Generate fresh token
        $token = $user->createToken('mobile_app_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user'    => [
                'id'           => $user->id,
                'user_name'    => $user->user_name,
                'phone_number' => $user->phone_number,
                'role_id'      => (int) $user->role,
                'status'       => $user->status,
            ],
            'token'   => $token
        ], 200);
    }

    /**
     * GET USER INFO
     */
    public function getUserInfo($id){        
       $user = User::findOrFail($id);

         $data = [
                'id'           => $user->id,
                'user_name'    => $user->user_name,
                'phone_number' => $user->phone_number,
                'role_id'      => (int) $user->role,
            ];

            return response()->json([
                'message' => 'User information retrieved successfully',
                'data'    => $data
        ], 200);
    }


        /**
     * GET ALL USERS AND THEIR INITIATED CLIENTS
     */
    public function getAllUsersWithClients(){
        // 1. Fetch all users and eager load their 'clients' relationship
        // This uses the clients() method defined in your User model
        $users = User::with('clients')->latest()->get();

        // 2. Format the data to be clean for the frontend
        $data = $users->map(function ($user) {
            return [
                'id' => $user->id,
                'created_at' => $user->created_at,
                'user_name' => $user->user_name,
                'phone_number' => $user->phone_number,
                'role' => $user->role,
                'status' => $user->status,
                'total_clients' => $user->clients->count(), // Summary count
                'clients' => $user->clients->map(function ($client) {
                    return [
                        'id' => $client->id,
                        'client_name' => $client->client_name,
                        'phone' => $client->phone_number,
                        'network' => $client->network,
                        'status' => $client->status,
                        'date' => $client->created_at->format('Y-m-d H:i')
                    ];
                })
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Users and their clients retrieved successfully',
            'data' => $data
        ], 200);
    }

    /**
     * LOGOUT
     */
    public function logout(Request $request)
    {
        // Revoke the token that was used to authenticate the current request
        //$request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ], 200);
    }
   

}
