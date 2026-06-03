<?php

namespace App\Http\Controllers;

use App\Exports\AbsencesExport;
use App\Exports\CongesExport;
use App\Exports\PointagesExport;
use App\Exports\RetardsExport;
use App\Models\Absence;
use App\Models\DemandeConge;
use App\Models\Pointage;
use App\Models\Retard;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Facades\Excel;

class RapportController extends Controller
{
    public function export(Request $request)
    {
        $data = $request->validate([
            'type'           => ['required', Rule::in(['conges', 'absences', 'retards', 'pointages'])],
            'format'         => ['required', Rule::in(['pdf', 'excel'])],
            'date_debut'     => ['nullable', 'date'],
            'date_fin'       => ['nullable', 'date'],
            'departement_id' => ['nullable', 'integer', 'exists:departements,id'],
            'service_id'     => ['nullable', 'integer', 'exists:services,id'],
        ]);

        $filters = [
            'date_debut'     => $data['date_debut']     ?? null,
            'date_fin'       => $data['date_fin']       ?? null,
            'departement_id' => $data['departement_id'] ?? null,
            'service_id'     => $data['service_id']     ?? null,
        ];

        if ($data['format'] === 'excel') {
            return $this->exportExcel($data['type'], $filters);
        }

        return $this->exportPdf($data['type'], $filters);
    }

    protected function exportExcel(string $type, array $filters)
    {
        $stamp = now()->format('Ymd_His');
        return match ($type) {
            'conges'    => Excel::download(new CongesExport($filters),    "rapport_conges_{$stamp}.xlsx"),
            'absences'  => Excel::download(new AbsencesExport($filters),  "rapport_absences_{$stamp}.xlsx"),
            'retards'   => Excel::download(new RetardsExport($filters),   "rapport_retards_{$stamp}.xlsx"),
            'pointages' => Excel::download(new PointagesExport($filters), "rapport_pointages_{$stamp}.xlsx"),
        };
    }

    protected function exportPdf(string $type, array $filters)
    {
        [$debut, $fin] = $this->resolveRange($filters);
        $userIds = $this->scopedUserIds($filters);

        [$titre, $colonnes, $lignes] = $this->buildPdfDataset($type, $debut, $fin, $userIds);

        $periode  = $debut->toDateString().' → '.$fin->toDateString();
        $genereLe = now()->format('d/m/Y H:i');
        $stamp    = now()->format('Ymd_His');

        $pdf = Pdf::loadView('rapports.rapport', [
            'titre'     => $titre,
            'periode'   => $periode,
            'genere_le' => $genereLe,
            'colonnes'  => $colonnes,
            'lignes'    => $lignes,
        ])->setPaper('a4', 'landscape');

        return $pdf->download("rapport_{$type}_{$stamp}.pdf");
    }

    /**
     * @return array{0: string, 1: array<string>, 2: array<int, array<int, string|int|null>>}
     */
    protected function buildPdfDataset(string $type, Carbon $debut, Carbon $fin, ?array $userIds): array
    {
        return match ($type) {
            'conges' => (function () use ($debut, $fin, $userIds) {
                $rows = DemandeConge::query()
                    ->with(['user.service'])
                    ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
                    ->whereDate('date_debut', '<=', $fin)
                    ->whereDate('date_fin', '>=', $debut)
                    ->orderByDesc('date_debut')
                    ->get();
                return [
                    'Rapport des congés',
                    ['Matricule', 'Employé', 'Service', 'Type', 'Du', 'Au', 'Jours', 'Statut'],
                    $rows->map(fn ($r) => [
                        $r->user?->matricule,
                        $r->user ? trim($r->user->prenom.' '.$r->user->nom) : '',
                        $r->user?->service?->nom,
                        $r->type,
                        optional($r->date_debut)->toDateString(),
                        optional($r->date_fin)->toDateString(),
                        $r->nb_jours,
                        $r->statut,
                    ])->all(),
                ];
            })(),

            'absences' => (function () use ($debut, $fin, $userIds) {
                $rows = Absence::query()
                    ->with(['user.service'])
                    ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
                    ->whereBetween('date', [$debut, $fin])
                    ->orderByDesc('date')
                    ->get();
                return [
                    'Rapport des absences',
                    ['Matricule', 'Employé', 'Service', 'Date', 'Type', 'Motif'],
                    $rows->map(fn ($r) => [
                        $r->user?->matricule,
                        $r->user ? trim($r->user->prenom.' '.$r->user->nom) : '',
                        $r->user?->service?->nom,
                        optional($r->date)->toDateString(),
                        $r->type,
                        $r->motif,
                    ])->all(),
                ];
            })(),

            'retards' => (function () use ($debut, $fin, $userIds) {
                $rows = Retard::query()
                    ->with(['user.service'])
                    ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
                    ->whereBetween('date', [$debut, $fin])
                    ->orderByDesc('date')
                    ->get();
                return [
                    'Rapport des retards',
                    ['Matricule', 'Employé', 'Service', 'Date', 'Durée (min)', 'Justifié'],
                    $rows->map(fn ($r) => [
                        $r->user?->matricule,
                        $r->user ? trim($r->user->prenom.' '.$r->user->nom) : '',
                        $r->user?->service?->nom,
                        optional($r->date)->toDateString(),
                        $r->duree_min,
                        $r->justifie ? 'Oui' : 'Non',
                    ])->all(),
                ];
            })(),

            'pointages' => (function () use ($debut, $fin, $userIds) {
                $rows = Pointage::query()
                    ->with(['user.service'])
                    ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
                    ->whereBetween('date', [$debut, $fin])
                    ->orderByDesc('date')
                    ->get();
                return [
                    'Rapport des pointages',
                    ['Matricule', 'Employé', 'Service', 'Date', 'Entrée', 'Sortie'],
                    $rows->map(fn ($r) => [
                        $r->user?->matricule,
                        $r->user ? trim($r->user->prenom.' '.$r->user->nom) : '',
                        $r->user?->service?->nom,
                        optional($r->date)->toDateString(),
                        $r->heure_entree ? $r->heure_entree->format('H:i') : null,
                        $r->heure_sortie ? $r->heure_sortie->format('H:i') : null,
                    ])->all(),
                ];
            })(),
        };
    }

    /** @return array{0: Carbon, 1: Carbon} */
    protected function resolveRange(array $filters): array
    {
        $debut = ! empty($filters['date_debut'])
            ? Carbon::parse($filters['date_debut'])->startOfDay()
            : Carbon::now()->startOfMonth();
        $fin = ! empty($filters['date_fin'])
            ? Carbon::parse($filters['date_fin'])->endOfDay()
            : Carbon::now()->endOfDay();
        if ($fin->lt($debut)) {
            [$debut, $fin] = [$fin->copy()->startOfDay(), $debut->copy()->endOfDay()];
        }

        return [$debut, $fin];
    }

    /** @return array<int>|null */
    protected function scopedUserIds(array $filters): ?array
    {
        $serviceId     = $filters['service_id']     ?? null;
        $departementId = $filters['departement_id'] ?? null;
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
}
