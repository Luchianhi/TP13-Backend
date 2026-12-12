<?php

use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Préfixe /api ajouté automatiquement (bootstrap/app.php)
// => /api/products, /api/products/{id}
Route::apiResource('products', ProductController::class)
    ->parameters(['products' => 'id']);

// LAB13 - étape 20 : endpoint du test de fumée (curl -f .../api/health || exit 1)
Route::get('health', function () {
    try {
        DB::select('select 1');

        return response()->json(['status' => 'UP', 'api' => 'laravel-api', 'database' => 'UP']);
    } catch (\Throwable $e) {
        return response()->json(['status' => 'DOWN', 'api' => 'laravel-api', 'database' => 'DOWN'], 503);
    }
});
