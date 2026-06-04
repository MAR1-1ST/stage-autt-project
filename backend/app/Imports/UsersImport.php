<?php

namespace App\Imports;

use App\Models\Departement;
use App\Models\Division;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Spatie\Permission\Models\Role;

class UsersImport implements ToCollection, WithHeadingRow, SkipsEmptyRows
{
    private int $created = 0;
    private array $errors = [];

    public function collection($rows): void
    {
        $rowNumber = 1;
        foreach ($rows as $row) {
            $rowNumber++;
            $data = is_array($row) ? $row : $row->toArray();

            $validator = Validator::make($data, [
                'matricule'     => ['required', 'string', 'max:50'],
                'nom'           => ['required', 'string', 'max:255'],
                'prenom'        => ['required', 'string', 'max:255'],
                'email'         => ['required', 'email', 'max:255'],
                'telephone'     => ['nullable'],
                'date_embauche' => ['nullable'],
                'departement'   => ['required', 'string'],
                'division'      => ['required', 'string'],
                'service'       => ['required', 'string'],
                'role'          => ['required', 'string'],
            ]);

            if ($validator->fails()) {
                $this->errors[] = [
                    'row'     => $rowNumber,
                    'message' => collect($validator->errors()->all())->implode(' '),
                ];
                continue;
            }

            if (User::where('matricule', $data['matricule'])->exists()) {
                $this->errors[] = ['row' => $rowNumber, 'message' => "Matricule {$data['matricule']} déjà utilisé."];
                continue;
            }
            if (User::where('email', $data['email'])->exists()) {
                $this->errors[] = ['row' => $rowNumber, 'message' => "Email {$data['email']} déjà utilisé."];
                continue;
            }

            $role = Role::where('name', $data['role'])->first();
            if (! $role) {
                $this->errors[] = ['row' => $rowNumber, 'message' => "Rôle « {$data['role']} » inconnu."];
                continue;
            }

            $code = Str::upper(Str::slug(Str::limit($data['departement'], 5, ''), '-'));
            $departement = Departement::firstOrCreate(
                ['nom' => $data['departement']],
                ['code' => $code ?: 'DEP-' . Str::upper(Str::random(4))]
            );
            $division = Division::firstOrCreate(
                ['nom' => $data['division'], 'departement_id' => $departement->id]
            );
            $service = Service::firstOrCreate(
                ['nom' => $data['service'], 'division_id' => $division->id]
            );

            $responsable_id = null;
            if (! empty($data['responsable_matricule'])) {
                $resp = User::where('matricule', $data['responsable_matricule'])->first();
                if (! $resp) {
                    $this->errors[] = [
                        'row'     => $rowNumber,
                        'message' => "Responsable matricule « {$data['responsable_matricule']} » introuvable.",
                    ];
                    continue;
                }
                $responsable_id = $resp->id;
            }

            $dateEmbauche = null;
            if (! empty($data['date_embauche'])) {
                try {
                    $dateEmbauche = is_numeric($data['date_embauche'])
                        ? \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject($data['date_embauche'])->format('Y-m-d')
                        : date('Y-m-d', strtotime($data['date_embauche']));
                } catch (\Throwable $e) {
                    $dateEmbauche = null;
                }
            }

            $tempPassword = Str::random(10);

            $user = User::create([
                'matricule'            => $data['matricule'],
                'nom'                  => $data['nom'],
                'prenom'               => $data['prenom'],
                'email'                => $data['email'],
                'telephone'            => $data['telephone'] ?? null,
                'date_embauche'        => $dateEmbauche,
                'service_id'           => $service->id,
                'responsable_id'       => $responsable_id,
                'password'             => Hash::make($tempPassword),
                'must_change_password' => true,
                'actif'                => true,
            ]);
            $user->assignRole($role->name);
            $this->created++;
        }
    }

    public function createdCount(): int
    {
        return $this->created;
    }

    public function errorsList(): array
    {
        return $this->errors;
    }
}
