<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DepartementController;
use App\Http\Controllers\DivisionController;
use App\Http\Controllers\ServiceController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    Route::middleware(['pwd.changed', 'permission:structure.manage'])->group(function () {
        Route::apiResource('departements', DepartementController::class);
        Route::apiResource('divisions', DivisionController::class);
        Route::apiResource('services', ServiceController::class);
    });
});
