<?php

namespace App\Exports;

use App\Exports\Concerns\ScopesByFilters;
use App\Models\Pointage;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class PointagesExport implements FromQuery, WithHeadings, WithMapping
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

        return Pointage::query()
            ->with(['user.service'])
            ->when($userIds !== null, fn ($q) => $q->whereIn('user_id', $userIds))
            ->whereBetween('date', [$debut, $fin])
            ->orderByDesc('date');
    }

    public function headings(): array
    {
        return ['Matricule', 'Employé', 'Service', 'Date', 'Entrée', 'Sortie'];
    }

    public function map($r): array
    {
        $u = $r->user;
        return [
            $u?->matricule,
            $u ? trim($u->prenom.' '.$u->nom) : '',
            $u?->service?->nom,
            optional($r->date)->toDateString(),
            $r->heure_entree ? $r->heure_entree->format('H:i') : null,
            $r->heure_sortie ? $r->heure_sortie->format('H:i') : null,
        ];
    }
}
