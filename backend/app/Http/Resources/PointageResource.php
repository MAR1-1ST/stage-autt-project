<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PointageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'date'         => optional($this->date)->toDateString(),
            'heure_entree' => $this->heure_entree
                ? $this->heure_entree->format('H:i')
                : null,
            'heure_sortie' => $this->heure_sortie
                ? $this->heure_sortie->format('H:i')
                : null,
            'user'         => $this->whenLoaded('user', fn () => [
                'id'      => $this->user->id,
                'nom'     => $this->user->nom,
                'prenom'  => $this->user->prenom,
                'service' => $this->user->relationLoaded('service') && $this->user->service
                    ? ['nom' => $this->user->service->nom]
                    : null,
            ]),
        ];
    }
}
