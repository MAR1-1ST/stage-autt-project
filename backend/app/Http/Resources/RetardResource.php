<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RetardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'        => $this->id,
            'date'      => optional($this->date)->toDateString(),
            'duree_min' => (int) $this->duree_min,
            'justifie'  => (bool) $this->justifie,
            'user'      => $this->whenLoaded('user', fn () => [
                'id'     => $this->user->id,
                'nom'    => $this->user->nom,
                'prenom' => $this->user->prenom,
            ]),
        ];
    }
}
