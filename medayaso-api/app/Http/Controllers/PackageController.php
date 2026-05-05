<?php

namespace App\Http\Controllers;

use App\Models\PackageModel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PackageController extends Controller
{
    /**
     * Fetch all packages
     */
    public function get_package()
    {
        $packages = PackageModel::all();

        return response()->json([
            'success' => true,
            'data' => $packages
        ]);
    }

    /**
     * Create a new package
     */
    public function store_package(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'package_name' => 'required|string|max:255',
            'amount' => 'required|numeric',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $package = PackageModel::create($request->all());

        return response()->json([
            'success' => true,
            'message' => 'Package created successfully',
            'data' => $package
        ], 201);
    }

    /**
     * Update an existing package
     */
    public function update_package(Request $request, $id)
    {
        $package = PackageModel::find($id);

        if (!$package) {
            return response()->json([
                'success' => false,
                'message' => 'Package not found'
            ], 404);
        }

        // 'sometimes' means it only validates if the field is present in the request
        $validator = Validator::make($request->all(), [
            'package_name' => 'sometimes|required|string|max:255',
            'amount' => 'sometimes|required|numeric'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $package->update($request->all());

        return response()->json([
            'success' => true,
            'message' => 'Package updated successfully',
            'data' => $package
        ]);
    }

    /**
     * Delete a package
     */
    public function delete_package($id)
    {
        $package = PackageModel::find($id);

        if (!$package) {
            return response()->json([
                'success' => false,
                'message' => 'Package not found'
            ], 404);
        }

        $package->delete();

        return response()->json([
            'success' => true,
            'message' => 'Package deleted successfully'
        ]);
    }
}