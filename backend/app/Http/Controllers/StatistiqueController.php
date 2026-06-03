<?php

namespace App\Http\Controllers;

use App\Models\Absence;
use App\Models\DemandeConge;
use App\Models\Retard;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;

class StatistiqueController extends Controller
{
    public function index(Request $request)
    {
        [$debut, $fin] = $this->resolveRange($request);
        $userIds = $this->scopedUserIds($request);

        $congesQuery = DemandeConge::query()
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereDate('date_debut', '<=', $fin)
            ->whereDate('date_fin', '>=', $debut);

        $statutBuckets = ['en_attente', 'approuvee', 'refusee', 'annulee'];
        $congesParStatut = array_fill_keys($statutBuckets, 0);
        foreach ((clone $congesQuery)->selectRaw('statut, count(*) as n')->groupBy('statut')->pluck('n', 'statut') as $k => $v) {
            $congesParStatut[$k] = (int) $v;
        }

        $congesParType = (clone $congesQuery)
            ->selectRaw('type, count(*) as count')
            ->groupBy('type')
            ->orderByDesc('count')
            ->get()
            ->map(fn ($r) => ['type' => $r->type, 'count' => (int) $r->count])
            ->all();

        $joursApprouves = (int) (clone $congesQuery)->where('statut', 'approuvee')->sum('nb_jours');

        $absencesQuery = Absence::query()
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereBetween('date', [$debut, $fin]);

        $absTotal = (clone $absencesQuery)->count();
        $absJust  = (clone $absencesQuery)->where('type', 'justifiee')->count();
        $absNon   = (clone $absencesQuery)->where('type', 'non_justifiee')->count();

        $retardsQuery = Retard::query()
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereBetween('date', [$debut, $fin]);

        $retTotal = (clone $retardsQuery)->count();
        $retJust  = (clone $retardsQuery)->where('justifie', true)->count();
        $retNon   = (clone $retardsQuery)->where('justifie', false)->count();
        $retDuree = (int) (clone $retardsQuery)->sum('duree_min');

        $parMois = $this->byMonth($debut, $fin, $absencesQuery, $retardsQuery);

        $approuvee = $congesParStatut['approuvee'];
        $refusee   = $congesParStatut['refusee'];
        $tauxBase  = $approuvee + $refusee;
        $taux      = $tauxBase > 0 ? round(($approuvee / $tauxBase) * 100, 1) : 0.0;

        return response()->json([
            'periode' => [
                'date_debut' => $debut->toDateString(),
                'date_fin'   => $fin->toDateString(),
            ],
            'conges_par_statut' => $congesParStatut,
            'conges_par_type'   => $congesParType,
            'jours_approuves'   => $joursApprouves,
            'absences' => [
                'total'         => $absTotal,
                'justifiee'     => $absJust,
                'non_justifiee' => $absNon,
            ],
            'retards' => [
                'total'            => $retTotal,
                'justifie'         => $retJust,
                'non_justifie'     => $retNon,
                'duree_totale_min' => $retDuree,
            ],
            'par_mois' => $parMois,
            'kpis' => [
                'demandes_en_attente' => $congesParStatut['en_attente'],
                'taux_approbation'    => $taux,
                'absences_periode'    => $absTotal,
                'retards_periode'     => $retTotal,
            ],
        ]);
    }

    /**
     * Resolve [debut, fin] from query (defaults: current month start -> today).
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    protected function resolveRange(Request $request): array
    {
        $debut = $request->query('date_debut')
            ? Carbon::parse($request->query('date_debut'))->startOfDay()
            : Carbon::now()->startOfMonth();
        $fin = $request->query('date_fin')
            ? Carbon::parse($request->query('date_fin'))->endOfDay()
            : Carbon::now()->endOfDay();

        if ($fin->lt($debut)) {
            [$debut, $fin] = [$fin->copy()->startOfDay(), $debut->copy()->endOfDay()];
        }

        return [$debut, $fin];
    }

    /**
     * Resolve scoped user IDs based on filters. Returns null if no scope (all users).
     *
     * @return array<int>|null
     */
    protected function scopedUserIds(Request $request): ?array
    {
        $serviceId     = $request->query('service_id');
        $departementId = $request->query('departement_id');

        if (! $serviceId && ! $departementId) {
            return null;
        }

        $q = User::query();
        if ($serviceId) {
            $q->where('service_id', $serviceId);
        } elseif ($departementId) {
            $q->whereHas('service.division', function ($sq) use ($departementId) {
                $sq->where('departement_id', $departementId);
            });
        }

        return $q->pluck('id')->all();
    }

    /**
     * Build monthly trend for absences & retards in [debut, fin].
     */
    protected function byMonth(Carbon $debut, Carbon $fin, $absencesQuery, $retardsQuery): array
    {
        $absencesByMonth = (clone $absencesQuery)
            ->selectRaw("DATE_FORMAT(date, '%Y-%m') as mois, count(*) as n")
            ->groupBy('mois')
            ->pluck('n', 'mois');

        $retardsByMonth = (clone $retardsQuery)
            ->selectRaw("DATE_FORMAT(date, '%Y-%m') as mois, count(*) as n")
            ->groupBy('mois')
            ->pluck('n', 'mois');

        $rows = [];
        $cursor = $debut->copy()->startOfMonth();
        $stop = $fin->copy()->startOfMonth();
        while ($cursor->lte($stop)) {
            $key = $cursor->format('Y-m');
            $rows[] = [
                'mois'     => $key,
                'absences' => (int) ($absencesByMonth[$key] ?? 0),
                'retards'  => (int) ($retardsByMonth[$key] ?? 0),
            ];
            $cursor->addMonth();
        }

        return $rows;
    }
}
