<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = $this->route('user')?->id;

        return [
            'matricule'      => ['sometimes', 'required', 'string', 'max:50', Rule::unique('users', 'matricule')->ignore($userId)],
            'nom'            => ['sometimes', 'required', 'string', 'max:255'],
            'prenom'         => ['sometimes', 'required', 'string', 'max:255'],
            'email'          => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
            'telephone'      => ['sometimes', 'nullable', 'string', 'max:50'],
            'date_embauche'  => ['sometimes', 'nullable', 'date'],
            'service_id'     => ['sometimes', 'nullable', 'exists:services,id'],
            'responsable_id' => ['sometimes', 'nullable', 'exists:users,id', Rule::notIn([$userId])],
            'role'           => ['sometimes', 'required', 'string', 'exists:roles,name'],
        ];
    }
}
