<?php

namespace Database\Seeders;

use App\Models\Parametre;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ParametreSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $defaults = [
            ['cle' => 'pointage_heure_debut',   'valeur' => '08:30',       'libelle' => 'Heure officielle de début de journée'],
            ['cle' => 'pointage_tolerance_min', 'valeur' => '15',          'libelle' => 'Tolérance avant retard (minutes)'],
            ['cle' => 'pointage_jours_travail', 'valeur' => '1,2,3,4,5',   'libelle' => 'Jours travaillés (0=Dim … 6=Sam)'],
        ];

        foreach ($defaults as $row) {
            Parametre::firstOrCreate(
                ['cle' => $row['cle']],
                ['valeur' => $row['valeur'], 'libelle' => $row['libelle']],
            );
        }
    }
}
