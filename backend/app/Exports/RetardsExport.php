<?php

namespace App\Exports;

use App\Exports\Concerns\ScopesByFilters;
use App\Models\Retard;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class RetardsExport implements FromQuery, WithHeadings, WithMapping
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

        return Retard::query()
            ->with(['user.service'])
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereBetween('date', [$debut, $fin])
            ->orderByDesc('date');
    }

    public function headings(): array
    {
        return ['Matricule', 'Employé', 'Service', 'Date', 'Durée (min)', 'Justifié'];
    }

    public function map($r): array
    {
        $u = $r->user;
        return [
            $u?->matricule,
            $u ? trim($u->prenom.' '.$u->nom) : '',
            $u?->service?->nom,
            optional($r->date)->toDateString(),
            $r->duree_min,
            $r->justifie ? 'Oui' : 'Non',
        ];
    }
}
