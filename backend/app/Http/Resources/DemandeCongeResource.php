<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DemandeCongeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'type'       => $this->type,
            'date_debut' => optional($this->date_debut)->toDateString(),
            'date_fin'   => optional($this->date_fin)->toDateString(),
            'nb_jours'   => (int) $this->nb_jours,
            'motif'      => $this->motif,
            'statut'     => $this->statut,
            'created_at' => optional($this->created_at)->toIso8601String(),
            'user'       => $this->whenLoaded('user', fn () => [
                'id'      => $this->user->id,
                'nom'     => $this->user->nom,
                'prenom'  => $this->user->prenom,
                'service' => $this->user->service ? ['nom' => $this->user->service->nom] : null,
            ]),
            'validations' => $this->whenLoaded('validations', fn () => $this->validations
                ->sortBy('niveau')
                ->values()
                ->map(fn ($v) => [
                    'id'            => $v->id,
                    'niveau'        => (int) $v->niveau,
                    'decision'      => $v->decision,
                    'commentaire'   => $v->commentaire,
                    'date_decision' => optional($v->date_decision)->toIso8601String(),
                    'validateur'    => $v->validateur ? [
                        'id'     => $v->validateur->id,
                        'nom'    => $v->validateur->nom,
                        'prenom' => $v->validateur->prenom,
                    ] : null,
                ])
                ->all()),
        ];
    }
}
