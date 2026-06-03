<?php

namespace App\Exports;

use App\Exports\Concerns\ScopesByFilters;
use App\Models\DemandeConge;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class CongesExport implements FromQuery, WithHeadings, WithMapping
{
    use ScopesByFilters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function query()
    {
        [$debut, $fin] = $this->resolveRange();
        $userIds = $this->scopedUserIds();

        return DemandeConge::query()
            ->with(['user.service'])
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereDate('date_debut', '<=', $fin)
            ->whereDate('date_fin', '>=', $debut)
            ->orderByDesc('date_debut');
    }

    public function headings(): array
    {
        return ['Matricule', 'Employé', 'Service', 'Type', 'Du', 'Au', 'Jours', 'Statut', 'Motif'];
    }

    public function map($r): array
    {
        $u = $r->user;
        return [
            $u?->matricule,
            $u ? trim($u->prenom.' '.$u->nom) : '',
            $u?->service?->nom,
            $r->type,
            optional($r->date_debut)->toDateString(),
            optional($r->date_fin)->toDateString(),
            $r->nb_jours,
            $r->statut,
            $r->motif,
        ];
    }
}
