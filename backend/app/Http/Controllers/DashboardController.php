<?php

namespace App\Http\Controllers;

use App\Http\Resources\DemandeCongeResource;
use App\Models\Absence;
use App\Models\DemandeConge;
use App\Models\Pointage;
use App\Models\Retard;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user        = $request->user();
        $today       = Carbon::today();
        $startOfMois = Carbon::now()->startOfMonth();

        $pointageJour = Pointage::where('user_id', $user->id)
            ->whereDate('date', $today)
            ->first();

        $pointageDuJour = $pointageJour
            ? [
                'heure_entree' => $pointageJour->heure_entree?->format('H:i'),
                'heure_sortie' => $pointageJour->heure_sortie?->format('H:i'),
            ]
            : null;

        $mesDemandesRecentes = DemandeConge::with(['user.service', 'validations.validateur'])
            ->where('user_id', $user->id)
            ->latest()
            ->take(5)
            ->get();

        $mesStats = [
            'demandes_en_attente' => DemandeConge::where('user_id', $user->id)
                ->where('statut', 'en_attente')
                ->count(),
            'jours_approuves_mois' => (int) DemandeConge::where('user_id', $user->id)
                ->where('statut', 'approuvee')
                ->whereDate('date_debut', '>=', $startOfMois)
                ->sum('nb_jours'),
            'retards_mois' => Retard::where('user_id', $user->id)
                ->whereDate('date', '>=', $startOfMois)
                ->count(),
            'absences_mois' => Absence::where('user_id', $user->id)
                ->whereDate('date', '>=', $startOfMois)
                ->count(),
        ];

        $payload = [
            'pointage_du_jour'      => $pointageDuJour,
            'mes_demandes_recentes' => DemandeCongeResource::collection($mesDemandesRecentes),
            'mes_stats'             => $mesStats,
        ];

        if ($user->can('conges.validate')) {
            $enAttente = DemandeConge::with(['user.service', 'validations.validateur'])
                ->where('statut', 'en_attente')
                ->get();

            $aValider = $enAttente->filter(function ($demande) use ($user) {
                $current = $demande->currentValidation();
                return $current && $current->validateur_id === $user->id;
            })->values();

            $payload['a_valider_count'] = $aValider->count();
            $payload['a_valider']       = DemandeCongeResource::collection($aValider->take(5));
        }

        if ($user->can('reports.generate')) {
            $statutBuckets = ['en_attente', 'approuvee', 'refusee', 'annulee'];
            $congesParStatut = array_fill_keys($statutBuckets, 0);
            foreach (DemandeConge::selectRaw('statut, count(*) as n')->groupBy('statut')->pluck('n', 'statut') as $k => $v) {
                $congesParStatut[$k] = (int) $v;
            }

            $payload['global'] = [
                'total_employes'      => User::where('actif', true)->count(),
                'demandes_en_attente' => DemandeConge::where('statut', 'en_attente')->count(),
                'absences_aujourdhui' => Absence::whereDate('date', $today)->count(),
                'retards_aujourdhui'  => Retard::whereDate('date', $today)->count(),
            ];
            $payload['conges_par_statut'] = $congesParStatut;
        }

        return response()->json($payload);
    }
}
