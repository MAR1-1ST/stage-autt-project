<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DemandeCongeController;
use App\Http\Controllers\DepartementController;
use App\Http\Controllers\DivisionController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ServiceController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    Route::middleware('pwd.changed')->group(function () {
        Route::middleware('permission:structure.manage')->group(function () {
            Route::apiResource('departements', DepartementController::class);
            Route::apiResource('divisions', DivisionController::class);
            Route::apiResource('services', ServiceController::class);
        });

        Route::get('/conges', [DemandeCongeController::class, 'index']);
        Route::get('/conges/{conge}', [DemandeCongeController::class, 'show']);
        Route::post('/conges/{conge}/annuler', [DemandeCongeController::class, 'annuler']);

        Route::middleware('permission:conges.create')->group(function () {
            Route::post('/conges', [DemandeCongeController::class, 'store']);
        });

        Route::middleware('permission:conges.validate')->group(function () {
            Route::post('/conges/{conge}/valider', [DemandeCongeController::class, 'valider']);
            Route::post('/conges/{conge}/refuser', [DemandeCongeController::class, 'refuser']);
        });

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('/notifications/lire-tout', [NotificationController::class, 'lireTout']);
        Route::post('/notifications/{notification}/lire', [NotificationController::class, 'lire']);
    });
});
