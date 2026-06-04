<?php

namespace App\Http\Controllers;

use App\Http\Resources\LogActiviteResource;
use App\Models\LogActivite;
use Illuminate\Http\Request;

class LogActiviteController extends Controller
{
    public function index(Request $request)
    {
        $query = LogActivite::query()->with('user');

        if ($search = $request->query('search')) {
            $query->where('details', 'like', "%{$search}%");
        }
        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }
        if ($action = $request->query('action')) {
            $query->where('action', $action);
        }
        if ($entite = $request->query('entite')) {
            $query->where('entite', $entite);
        }
        if ($dateDebut = $request->query('date_debut')) {
            $query->whereDate('created_at', '>=', $dateDebut);
        }
        if ($dateFin = $request->query('date_fin')) {
            $query->whereDate('created_at', '<=', $dateFin);
        }

        $query->latest();

        return LogActiviteResource::collection($query->paginate(20));
    }
}
