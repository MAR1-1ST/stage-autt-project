<?php

namespace App\Exports\Concerns;

use App\Models\User;
use Carbon\Carbon;

trait ScopesByFilters
{
    protected array $filters = [];

    public function withFilters(array $filters): static
    {
        $this->filters = $filters;

        return $this;
    }

    /** @return array{0: Carbon, 1: Carbon} */
    protected function resolveRange(): array
    {
        $debut = ! empty($this->filters['date_debut'])
            ? Carbon::parse($this->filters['date_debut'])->startOfDay()
            : Carbon::now()->startOfMonth();
        $fin = ! empty($this->filters['date_fin'])
            ? Carbon::parse($this->filters['date_fin'])->endOfDay()
            : Carbon::now()->endOfDay();
        if ($fin->lt($debut)) {
            [$debut, $fin] = [$fin->copy()->startOfDay(), $debut->copy()->endOfDay()];
        }

        return [$debut, $fin];
    }

    /** @return array<int>|null */
    protected function scopedUserIds(): ?array
    {
        $serviceId     = $this->filters['service_id'] ?? null;
        $departementId = $this->filters['departement_id'] ?? null;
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
