<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LogActiviteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'action'     => $this->action,
            'entite'     => $this->entite,
            'details'    => $this->details,
            'ip'         => $this->ip,
            'user'       => $this->user
                ? ['nom' => $this->user->nom, 'prenom' => $this->user->prenom]
                : null,
            'created_at' => optional($this->created_at)->format('Y-m-d H:i:s'),
        ];
    }
}
