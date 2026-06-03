<?php

namespace App\Http\Controllers;

use App\Http\Resources\PointageResource;
use App\Models\Pointage;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PointageController extends Controller
{
    public function pointer(Request $request)
    {
        $user  = $request->user();
        $today = now()->toDateString();
        $now   = now()->format('H:i:s');

        $pointage = Pointage::firstOrNew([
            'user_id' => $user->id,
            'date'    => $today,
        ]);

        if (! $pointage->exists) {
            $pointage->heure_entree = $now;
            $pointage->save();
        } elseif ($pointage->heure_entree && ! $pointage->heure_sortie) {
            $pointage->heure_sortie = $now;
            $pointage->save();
        } else {
            return response()->json([
                'message' => 'Déjà pointé pour aujourd\'hui.',
            ], 409);
        }

        $pointage->load('user.service');

        return new PointageResource($pointage);
    }

    public function scan(Request $request)
    {
        if (! $request->user()->hasAnyRole(['Admin', 'RH'])) {
            return response()->json(['message' => 'Accès refusé'], 403);
        }

        $data = $request->validate([
            'matricule' => ['required', 'string'],
        ]);

        $target = User::where('matricule', $data['matricule'])->first();
        if (! $target) {
            return response()->json(['message' => 'Aucun employé avec ce matricule.'], 404);
        }
        if (! $target->actif) {
            return response()->json(['message' => 'Cet employé est inactif.'], 422);
        }

        $today = now()->toDateString();
        $now   = now()->format('H:i:s');

        $pointage = Pointage::firstOrNew([
            'user_id' => $target->id,
            'date'    => $today,
        ]);

        if (! $pointage->exists) {
            $pointage->heure_entree = $now;
            $pointage->save();
            $sens = 'entree';
        } elseif ($pointage->heure_entree && ! $pointage->heure_sortie) {
            $pointage->heure_sortie = $now;
            $pointage->save();
            $sens = 'sortie';
        } else {
            return response()->json([
                'message' => sprintf(
                    '%s %s a déjà pointé aujourd\'hui.',
                    $target->prenom,
                    $target->nom,
                ),
            ], 409);
        }

        $pointage->load('user.service');

        return (new PointageResource($pointage))
            ->additional(['sens' => $sens]);
    }

    public function monStatut(Request $request)
    {
        $pointage = Pointage::where('user_id', $request->user()->id)
            ->whereDate('date', now()->toDateString())
            ->first();

        if (! $pointage) {
            return response()->json(['data' => null]);
        }

        $pointage->load('user.service');

        return new PointageResource($pointage);
    }

    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Pointage::query()->with('user.service');

        if ($user->hasRole('Employe')) {
            $query->where('user_id', $user->id);
        } elseif ($user->hasRole('Responsable') && ! $user->hasAnyRole(['Admin', 'RH'])) {
            $ids = $user->subordonnes()->pluck('id')->push($user->id);
            $query->whereIn('user_id', $ids);
        }

        if ($date = $request->query('date')) {
            $query->whereDate('date', $date);
        }
        if ($debut = $request->query('date_debut')) {
            $query->whereDate('date', '>=', $debut);
        }
        if ($fin = $request->query('date_fin')) {
            $query->whereDate('date', '<=', $fin);
        }
        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }
        if ($search = $request->query('search')) {
            $like = '%' . $search . '%';
            $query->whereHas('user', function ($q) use ($like) {
                $q->where('nom', 'like', $like)
                    ->orWhere('prenom', 'like', $like)
                    ->orWhere('matricule', 'like', $like);
            });
        }

        $query->orderByDesc('date')->orderByDesc('id');

        return PointageResource::collection($query->paginate(15));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'user_id'      => ['required', 'exists:users,id'],
            'date'         => ['required', 'date'],
            'heure_entree' => ['nullable', 'date_format:H:i'],
            'heure_sortie' => ['nullable', 'date_format:H:i'],
        ]);

        $exists = Pointage::where('user_id', $data['user_id'])
            ->whereDate('date', $data['date'])
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Un pointage existe déjà pour cet employé à cette date.',
            ], 409);
        }

        $pointage = Pointage::create([
            'user_id'      => $data['user_id'],
            'date'         => $data['date'],
            'heure_entree' => $data['heure_entree'] ?? null,
            'heure_sortie' => $data['heure_sortie'] ?? null,
        ]);

        $pointage->load('user.service');

        return new PointageResource($pointage);
    }

    public function update(Request $request, Pointage $pointage)
    {
        $data = $request->validate([
            'heure_entree' => ['nullable', 'date_format:H:i'],
            'heure_sortie' => ['nullable', 'date_format:H:i'],
        ]);

        $pointage->update($data);
        $pointage->load('user.service');

        return new PointageResource($pointage);
    }

    public function destroy(Pointage $pointage)
    {
        $pointage->delete();

        return response()->noContent();
    }
}
