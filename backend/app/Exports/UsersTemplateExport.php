<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithHeadings;

class UsersTemplateExport implements FromArray, WithHeadings
{
    public function headings(): array
    {
        return [
            'matricule',
            'nom',
            'prenom',
            'email',
            'telephone',
            'date_embauche',
            'departement',
            'division',
            'service',
            'role',
            'responsable_matricule',
        ];
    }

    public function array(): array
    {
        return [
            [
                'EMP9001',
                'Dupont',
                'Marie',
                'marie.dupont@autt.ma',
                '0600000000',
                '2026-01-15',
                'Direction Urbanisme',
                'Division Plans',
                'Service Cartographie',
                'Employe',
                'RES0001',
            ],
        ];
    }
}
