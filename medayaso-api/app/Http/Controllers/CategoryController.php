<?php

namespace App\Http\Controllers;

use App\Models\CategoryModel;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    /**
     * Get all categories
     */
    public function index()
    {
        $categories = CategoryModel::latest()->get();
        return response()->json($categories);
    }

    /**
     * Add a new category
     */
    public function store(Request $request)
    {
        $request->validate([
            'category' => 'required|string|max:255|unique:category_models,category',
        ]);

        $category = CategoryModel::create([
            'category' => $request->category
        ]);

        return response()->json([
            'message' => 'Category created successfully',
            'data' => $category
        ], 201);
    }

    /**
     * Delete a category
     */
    public function destroy($id)
    {
        $category = CategoryModel::find($id);

        if (!$category) {
            return response()->json(['message' => 'Category not found'], 404);
        }

        $category->delete();

        return response()->json(['message' => 'Category deleted successfully']);
    }
}