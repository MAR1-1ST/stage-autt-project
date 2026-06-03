<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AbsenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'    => $this->id,
            'date'  => optional($this->date)->toDateString(),
            'type'  => $this->type,
            'motif' => $this->motif,
            'user'  => $this->whenLoaded('user', fn () => [
                'id'     => $this->user->id,
                'nom'    => $this->user->nom,
                'prenom' => $this->user->prenom,
            ]),
        ];
    }
}
