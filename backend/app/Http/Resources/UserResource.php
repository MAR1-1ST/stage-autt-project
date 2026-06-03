<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                   => $this->id,
            'matricule'            => $this->matricule,
            'nom'                  => $this->nom,
            'prenom'               => $this->prenom,
            'email'                => $this->email,
            'telephone'            => $this->telephone,
            'must_change_password' => (bool) $this->must_change_password,
            'actif'                => (bool) $this->actif,
            'service'              => $this->service ? ['nom' => $this->service->nom] : null,
            'roles'                => $this->getRoleNames(),
            'permissions'          => $this->getAllPermissions()->pluck('name'),
        ];
    }
}
