<?php

namespace App\Http\Controllers;

use App\Http\Resources\DemandeCongeResource;
use App\Models\DemandeConge;
use Carbon\Carbon;
use Illuminate\Http\Request;

class CalendrierController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $moisParam = $request->query('mois');
        try {
            $start = $moisParam
                ? Carbon::createFromFormat('Y-m', $moisParam)->startOfMonth()
                : Carbon::now()->startOfMonth();
        } catch (\Exception $e) {
            return response()->json(['message' => 'Mois invalide'], 422);
        }
        $end = (clone $start)->endOfMonth();

        $query = DemandeConge::query()
            ->with('user')
            ->where('statut', 'approuvee')
            ->whereDate('date_debut', '<=', $end)
            ->whereDate('date_fin', '>=', $start);

        if ($user->can('conges.view_all')) {
            // RH/Admin -> tous
        } elseif ($user->can('conges.validate')) {
            $ids = $user->subordonnes()->pluck('id')->all();
            $ids[] = $user->id;
            $query->whereIn('user_id', $ids);
        } else {
            $query->where('user_id', $user->id);
        }

        return DemandeCongeResource::collection($query->get());
    }
}
