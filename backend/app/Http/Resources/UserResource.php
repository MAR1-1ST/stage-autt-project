<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $service     = $this->service;
        $division    = $service?->division;
        $departement = $division?->departement;
        $responsable = $this->responsable;

        return [
            'id'                   => $this->id,
            'matricule'            => $this->matricule,
            'nom'                  => $this->nom,
            'prenom'               => $this->prenom,
            'email'                => $this->email,
            'telephone'            => $this->telephone,
            'photo'                => $this->photo,
            'date_embauche'        => $this->date_embauche?->toDateString(),
            'actif'                => (bool) $this->actif,
            'must_change_password' => (bool) $this->must_change_password,
            'role'                 => $this->getRoleNames()->first(),
            'roles'                => $this->getRoleNames(),
            'permissions'          => $this->getAllPermissions()->pluck('name'),
            'service'              => $service ? ['id' => $service->id, 'nom' => $service->nom] : null,
            'division'             => $division ? ['id' => $division->id, 'nom' => $division->nom] : null,
            'departement'          => $departement ? ['id' => $departement->id, 'nom' => $departement->nom] : null,
            'responsable'          => $responsable ? [
                'id'     => $responsable->id,
                'nom'    => $responsable->nom,
                'prenom' => $responsable->prenom,
            ] : null,
        ];
    }
}
