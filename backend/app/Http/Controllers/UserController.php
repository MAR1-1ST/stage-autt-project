<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Imports\UsersImport;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $minimal = $request->boolean('minimal');

        $query = User::query()
            ->with(['service.division.departement', 'responsable', 'roles']);

        if ($minimal) {
            $users = $query
                ->where('actif', true)
                ->orderBy('nom')
                ->orderBy('prenom')
                ->get(['id', 'matricule', 'nom', 'prenom', 'service_id']);

            return response()->json(['data' => $users]);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $like = '%' . $search . '%';
                $q->where('matricule', 'like', $like)
                    ->orWhere('nom', 'like', $like)
                    ->orWhere('prenom', 'like', $like)
                    ->orWhere('email', 'like', $like);
            });
        }

        if ($role = $request->query('role')) {
            $query->whereHas('roles', fn ($q) => $q->where('name', $role));
        }

        if ($request->filled('service_id')) {
            $query->where('service_id', $request->integer('service_id'));
        }

        if ($request->filled('actif')) {
            $query->where('actif', $request->boolean('actif'));
        }

        $query->orderBy('nom')->orderBy('prenom');

        $paginator = $query->paginate(12);

        return UserResource::collection($paginator);
    }

    public function store(StoreUserRequest $request)
    {
        $data = $request->validated();
        $tempPassword = Str::random(10);

        $user = User::create([
            'matricule'            => $data['matricule'],
            'nom'                  => $data['nom'],
            'prenom'               => $data['prenom'],
            'email'                => $data['email'],
            'telephone'            => $data['telephone'] ?? null,
            'date_embauche'        => $data['date_embauche'] ?? null,
            'service_id'           => $data['service_id'] ?? null,
            'responsable_id'       => $data['responsable_id'] ?? null,
            'password'             => Hash::make($tempPassword),
            'must_change_password' => true,
            'actif'                => true,
        ]);

        $user->assignRole($data['role']);
        $user->load(['service.division.departement', 'responsable', 'roles']);

        return response()->json([
            'user'          => new UserResource($user),
            'temp_password' => $tempPassword,
        ], 201);
    }

    public function show(User $user)
    {
        $user->load(['service.division.departement', 'responsable', 'roles']);

        return new UserResource($user);
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $data = $request->validated();

        $user->update([
            'matricule'      => $data['matricule'] ?? $user->matricule,
            'nom'            => $data['nom'] ?? $user->nom,
            'prenom'         => $data['prenom'] ?? $user->prenom,
            'email'          => $data['email'] ?? $user->email,
            'telephone'      => array_key_exists('telephone', $data) ? $data['telephone'] : $user->telephone,
            'date_embauche'  => array_key_exists('date_embauche', $data) ? $data['date_embauche'] : $user->date_embauche,
            'service_id'     => array_key_exists('service_id', $data) ? $data['service_id'] : $user->service_id,
            'responsable_id' => array_key_exists('responsable_id', $data) ? $data['responsable_id'] : $user->responsable_id,
        ]);

        if (! empty($data['role'])) {
            $user->syncRoles([$data['role']]);
        }

        $user->load(['service.division.departement', 'responsable', 'roles']);

        return new UserResource($user);
    }

    public function destroy(User $user)
    {
        $user->update(['actif' => false]);

        return response()->noContent();
    }

    public function toggleActif(User $user)
    {
        $user->update(['actif' => ! $user->actif]);
        $user->load(['service.division.departement', 'responsable', 'roles']);

        return new UserResource($user);
    }

    public function resetPassword(User $user)
    {
        $tempPassword = Str::random(10);
        $user->update([
            'password'             => Hash::make($tempPassword),
            'must_change_password' => true,
        ]);

        return response()->json(['temp_password' => $tempPassword]);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $import = new UsersImport();
        Excel::import($import, $request->file('file'));

        return response()->json([
            'created' => $import->createdCount(),
            'errors'  => $import->errorsList(),
        ]);
    }

    public function importTemplate()
    {
        return Excel::download(
            new \App\Exports\UsersTemplateExport(),
            'modele_import_employes.xlsx'
        );
    }
}
