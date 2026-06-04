<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'matricule'      => ['required', 'string', 'max:50', 'unique:users,matricule'],
            'nom'            => ['required', 'string', 'max:255'],
            'prenom'         => ['required', 'string', 'max:255'],
            'email'          => ['required', 'email', 'max:255', 'unique:users,email'],
            'telephone'      => ['nullable', 'string', 'max:50'],
            'date_embauche'  => ['nullable', 'date'],
            'service_id'     => ['nullable', 'exists:services,id'],
            'responsable_id' => ['nullable', 'exists:users,id'],
            'role'           => ['required', 'string', 'exists:roles,name'],
        ];
    }
}
