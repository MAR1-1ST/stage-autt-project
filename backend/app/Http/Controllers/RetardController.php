<?php

namespace App\Http\Controllers;

use App\Http\Resources\RetardResource;
use App\Models\Retard;
use Illuminate\Http\Request;

class RetardController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Retard::query()->with('user');

        if ($user->hasRole('Employe')) {
            $query->where('user_id', $user->id);
        } elseif ($user->hasRole('Responsable') && ! $user->hasAnyRole(['Admin', 'RH'])) {
            $ids = $user->subordonnes()->pluck('id')->push($user->id);
            $query->whereIn('user_id', $ids);
        }

        if ($date = $request->query('date')) {
            $query->whereDate('date', $date);
        }
        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }
        if (! is_null($request->query('justifie'))) {
            $query->where('justifie', filter_var($request->query('justifie'), FILTER_VALIDATE_BOOLEAN));
        }

        $query->orderByDesc('date')->orderByDesc('id');

        return RetardResource::collection($query->paginate(15));
    }

    public function justifier(Retard $retard)
    {
        $retard->update(['justifie' => true]);
        $retard->load('user');

        return new RetardResource($retard);
    }
}
