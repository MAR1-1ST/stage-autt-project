<?php

use App\Http\Controllers\AbsenceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CalendrierController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemandeCongeController;
use App\Http\Controllers\DepartementController;
use App\Http\Controllers\DivisionController;
use App\Http\Controllers\LogActiviteController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ParametreController;
use App\Http\Controllers\PointageController;
use App\Http\Controllers\RapportController;
use App\Http\Controllers\RetardController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\StatistiqueController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    Route::middleware('pwd.changed')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);

        Route::middleware('permission:structure.manage')->group(function () {
            Route::apiResource('departements', DepartementController::class);
            Route::apiResource('divisions', DivisionController::class);
            Route::apiResource('services', ServiceController::class);
        });

        Route::get('/calendrier', [CalendrierController::class, 'index']);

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

        Route::post('/pointage/pointer', [PointageController::class, 'pointer']);
        Route::get('/pointage/mon-statut', [PointageController::class, 'monStatut']);

        Route::middleware('role:Admin|RH')->group(function () {
            Route::post('/pointage/scan', [PointageController::class, 'scan']);
            Route::post('/pointage', [PointageController::class, 'store']);
            Route::patch('/pointage/{pointage}', [PointageController::class, 'update']);
            Route::put('/pointage/{pointage}', [PointageController::class, 'update']);
            Route::delete('/pointage/{pointage}', [PointageController::class, 'destroy']);
        });

        Route::middleware('permission:pointage.view')->group(function () {
            Route::get('/pointage', [PointageController::class, 'index']);
            Route::get('/retards', [RetardController::class, 'index']);
            Route::get('/absences', [AbsenceController::class, 'index']);
        });

        Route::middleware('role:Admin|RH')->group(function () {
            Route::post('/retards/{retard}/justifier', [RetardController::class, 'justifier']);
            Route::post('/absences', [AbsenceController::class, 'store']);
            Route::post('/absences/{absence}/justifier', [AbsenceController::class, 'justifier']);
        });

        Route::middleware('permission:users.manage')->group(function () {
            Route::get('/users/import/template', [UserController::class, 'importTemplate']);
            Route::post('/users/import', [UserController::class, 'import']);
            Route::post('/users/{user}/toggle-actif', [UserController::class, 'toggleActif']);
            Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword']);
            Route::apiResource('users', UserController::class);
            Route::get('/roles', [RoleController::class, 'index']);
        });

        Route::middleware('permission:reports.generate')->group(function () {
            Route::get('/statistiques', [StatistiqueController::class, 'index']);
            Route::get('/rapports/export', [RapportController::class, 'export']);
        });

        Route::middleware('permission:logs.view')->group(function () {
            Route::get('/logs', [LogActiviteController::class, 'index']);
        });

        Route::middleware('role:Admin|RH')->group(function () {
            Route::get('/parametres', [ParametreController::class, 'index']);
            Route::put('/parametres', [ParametreController::class, 'update']);
        });

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('/notifications/lire-tout', [NotificationController::class, 'lireTout']);
        Route::post('/notifications/{notification}/lire', [NotificationController::class, 'lire']);
    });
});
