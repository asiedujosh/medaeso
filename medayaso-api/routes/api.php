<?php

use App\Http\Controllers\UserController;
use App\Http\Controllers\InitiateClientController;
use App\Http\Controllers\PlanController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PackageController;
use App\Http\Controllers\HubtelCallbackController;
use App\Http\Controllers\SystemController;
use Illuminate\Support\Facades\Route;


// Public routes
Route::post('/register', [UserController::class, 'register']);
Route::post('/login', [UserController::class, 'login']);
Route::post('/start-plan', [PlanController::class, 'start_plan']);
Route::post('/store-package', [PackageController::class, 'store_package']);
Route::post('/plans/trigger-deductions', [PlanController::class, 'manualTriggerDeductions']);
Route::post('/plans/manual-debit',       [PlanController::class, 'manualDebitPlan']);
Route::put('/plans/cancel/{id}',         [PlanController::class, 'cancelPlan']);
Route::post('/products/trigger-deductions', [ProductController::class, 'manualTriggerProductDeductions']);
Route::post('/products/manual-debit',       [ProductController::class, 'manualDebitProduct']);

Route::get('/get-package', [PackageController::class, 'get_package']);
Route::get('/get-user/{id}', [UserController::class, 'getUserInfo']);
Route::get('/get-all-staff', [UserController::class, 'getAllUsersWithClients']);
Route::get('/get-transaction-report', [PlanController::class, 'getTransactionReport']);
Route::get('/get-product-transaction-report', [ProductController::class, 'getProductTransactionReport']);
Route::get('/get-plan-details/{id}',[PlanController::class, 'getPlanDetailsWithStats']);
Route::get('/get-product-transaction-details/{id}', [ProductController::class, 'getProductPlanDetails']);

Route::get('/get-category', [CategoryController::class, 'index']);
Route::post('/add-category', [CategoryController::class, 'store']);
Route::delete('/category-del/{id}', [categoryController::class, 'destroy']);

Route::get('/products', [ProductController::class, 'index']);
Route::post('/products', [ProductController::class, 'store']);
Route::post('/products/{id}', [ProductController::class, 'update']); // Use POST for updates with images
Route::put('/product-cancel/{id}', [ProductController::class, 'cancel_transaction']);
Route::delete('/products/{id}', [ProductController::class, 'destroy']);

Route::post('/start-product-plan', [ProductController::class, 'start_product_transaction']);
Route::post('/swap-product/{id}', [ProductController::class, 'swap_product_transaction']);
Route::post('/initiate', [InitiateClientController::class, 'initiate']);
Route::post('/verify', [InitiateClientController::class, 'verify']);
Route::post('/verify-status', [InitiateClientController::class, 'verify_status']);
Route::post('/reactivate/{id}', [InitiateClientController::class, 'reactivate_user']);
Route::get('/get-all-users', [InitiateClientController::class, 'get_all_users']);
Route::post('/deactivate-user/{id}', [InitiateClientController::class, 'deactivate_user']);
Route::post('/reactivate-user/{id}', [InitiateClientController::class, 'reactivate_user']);
Route::put('/update-package/{id}', [PackageController::class, 'update_package']);

Route::delete('/delete-package/{id}', [PackageController::class, 'delete_package']);
Route::delete('/delete-user/{id}', [InitiateClientController::class, 'delete_deactivated_user']);

Route::post('/callbacks/hubtel/preapproval', [HubtelCallbackController::class, 'handlePreapproval']);
Route::post('/callbacks/hubtel/plan',        [HubtelCallbackController::class, 'handlePlanDeduction']);
Route::post('/callbacks/hubtel/product',     [HubtelCallbackController::class, 'handleProductDeduction']);
Route::post('/hubtel/preapproval-callback',  [HubtelCallbackController::class, 'handleReactivationCallback']);

Route::post('/clients/cancel-and-reactivate', [InitiateClientController::class, 'cancelAndReactivate']);
Route::get('/clients/check-exists/{msisdn}',  [InitiateClientController::class, 'checkClientExists']);

// Protected routes (Requires Token)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [UserController::class, 'logout']);
});

// System Admin only — protected by AdminOnly middleware
Route::middleware('admin.only')->group(function () {
    Route::post('/system/reset', [SystemController::class, 'resetSystem']);
});


