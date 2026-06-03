<?php

namespace Database\Seeders;

use App\Models\Departement;
use App\Models\Division;
use App\Models\Service;
use App\Models\Validation;
use App\Models\DemandeConge;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // ---------- Org tree ----------
        $deptA = Departement::create(['nom' => 'Direction Urbanisme',     'code' => 'DEP-A']);
        $deptB = Departement::create(['nom' => 'Direction Administrative', 'code' => 'DEP-B']);

        $divA1 = Division::create(['nom' => 'Division Plans',       'departement_id' => $deptA->id]);
        $divA2 = Division::create(['nom' => 'Division Permis',      'departement_id' => $deptA->id]);
        $divB1 = Division::create(['nom' => 'Division RH',          'departement_id' => $deptB->id]);
        $divB2 = Division::create(['nom' => 'Division Finance',     'departement_id' => $deptB->id]);

        $svcA1a = Service::create(['nom' => 'Service Cartographie',  'division_id' => $divA1->id]);
        $svcA1b = Service::create(['nom' => 'Service SIG',           'division_id' => $divA1->id]);
        $svcA2a = Service::create(['nom' => 'Service Construire',    'division_id' => $divA2->id]);
        $svcA2b = Service::create(['nom' => 'Service Lotir',         'division_id' => $divA2->id]);
        $svcB1a = Service::create(['nom' => 'Service Recrutement',   'division_id' => $divB1->id]);
        $svcB1b = Service::create(['nom' => 'Service Paie',          'division_id' => $divB1->id]);
        $svcB2a = Service::create(['nom' => 'Service Comptabilité',  'division_id' => $divB2->id]);
        $svcB2b = Service::create(['nom' => 'Service Budget',        'division_id' => $divB2->id]);

        // ---------- Users ----------
        $admin = User::create([
            'matricule'            => 'ADM0001',
            'nom'                  => 'Admin',
            'prenom'               => 'Super',
            'email'                => 'admin@autt.ma',
            'password'             => Hash::make('password'),
            'must_change_password' => false,
            'actif'                => true,
        ]);
        $admin->assignRole('Admin');

        $rh = User::create([
            'matricule'            => 'RH0001',
            'nom'                  => 'Benali',
            'prenom'               => 'Salma',
            'email'                => 'rh@autt.ma',
            'service_id'           => $svcB1a->id,
            'password'             => Hash::make('password'),
            'must_change_password' => false,
            'actif'                => true,
        ]);
        $rh->assignRole('RH');

        $respA = User::create([
            'matricule'            => 'RES0001',
            'nom'                  => 'El Amrani',
            'prenom'               => 'Karim',
            'email'                => 'resp.a@autt.ma',
            'service_id'           => $svcA1a->id,
            'password'             => Hash::make('password'),
            'must_change_password' => false,
            'actif'                => true,
        ]);
        $respA->assignRole('Responsable');

        $respB = User::create([
            'matricule'            => 'RES0002',
            'nom'                  => 'Tazi',
            'prenom'               => 'Nadia',
            'email'                => 'resp.b@autt.ma',
            'service_id'           => $svcB2a->id,
            'password'             => Hash::make('password'),
            'must_change_password' => false,
            'actif'                => true,
        ]);
        $respB->assignRole('Responsable');

        $employes = [
            ['matricule' => 'EMP0001', 'nom' => 'Bennani',  'prenom' => 'Youssef', 'email' => 'emp1@autt.ma', 'service_id' => $svcA1a->id, 'responsable_id' => $respA->id],
            ['matricule' => 'EMP0002', 'nom' => 'Cherkaoui','prenom' => 'Imane',   'email' => 'emp2@autt.ma', 'service_id' => $svcA1b->id, 'responsable_id' => $respA->id],
            ['matricule' => 'EMP0003', 'nom' => 'Idrissi',  'prenom' => 'Omar',    'email' => 'emp3@autt.ma', 'service_id' => $svcA2a->id, 'responsable_id' => $respA->id],
            ['matricule' => 'EMP0004', 'nom' => 'Fassi',    'prenom' => 'Leila',   'email' => 'emp4@autt.ma', 'service_id' => $svcA2b->id, 'responsable_id' => $respA->id],
            ['matricule' => 'EMP0005', 'nom' => 'Alaoui',   'prenom' => 'Hamza',   'email' => 'emp5@autt.ma', 'service_id' => $svcB1a->id, 'responsable_id' => $respB->id],
            ['matricule' => 'EMP0006', 'nom' => 'Sebti',    'prenom' => 'Sara',    'email' => 'emp6@autt.ma', 'service_id' => $svcB1b->id, 'responsable_id' => $respB->id],
            ['matricule' => 'EMP0007', 'nom' => 'Kabbaj',   'prenom' => 'Mehdi',   'email' => 'emp7@autt.ma', 'service_id' => $svcB2a->id, 'responsable_id' => $respB->id],
            ['matricule' => 'EMP0008', 'nom' => 'Lahlou',   'prenom' => 'Fatima',  'email' => 'emp8@autt.ma', 'service_id' => $svcB2b->id, 'responsable_id' => $respB->id],
        ];

        $createdEmployes = [];
        foreach ($employes as $data) {
            $u = User::create(array_merge($data, [
                'password'             => Hash::make('password'),
                'must_change_password' => false,
                'actif'                => true,
            ]));
            $u->assignRole('Employe');
            $createdEmployes[] = $u;
        }

        // ---------- Sample DemandeConge + Validation ----------
        $samples = [
            ['emp' => $createdEmployes[0], 'resp' => $respA, 'type' => 'annuel',  'debut' => '2026-06-10', 'fin' => '2026-06-14', 'jours' => 5, 'statut' => 'approuvee'],
            ['emp' => $createdEmployes[1], 'resp' => $respA, 'type' => 'maladie', 'debut' => '2026-06-05', 'fin' => '2026-06-06', 'jours' => 2, 'statut' => 'approuvee'],
            ['emp' => $createdEmployes[4], 'resp' => $respB, 'type' => 'annuel',  'debut' => '2026-07-01', 'fin' => '2026-07-15', 'jours' => 14,'statut' => 'en_attente'],
            ['emp' => $createdEmployes[5], 'resp' => $respB, 'type' => 'annuel',  'debut' => '2026-06-20', 'fin' => '2026-06-22', 'jours' => 3, 'statut' => 'refusee'],
            ['emp' => $createdEmployes[2], 'resp' => $respA, 'type' => 'annuel',  'debut' => '2026-08-01', 'fin' => '2026-08-10', 'jours' => 9, 'statut' => 'en_attente'],
        ];

        foreach ($samples as $s) {
            $dc = DemandeConge::create([
                'user_id'    => $s['emp']->id,
                'type'       => $s['type'],
                'date_debut' => $s['debut'],
                'date_fin'   => $s['fin'],
                'nb_jours'   => $s['jours'],
                'motif'      => $s['type'] === 'maladie' ? 'Certificat médical fourni' : null,
                'statut'     => $s['statut'],
            ]);

            // Niveau 1 — Responsable
            $decisionN1 = match ($s['statut']) {
                'approuvee'  => 'approuve',
                'refusee'    => 'refuse',
                'en_attente' => null,
            };
            Validation::create([
                'demande_conge_id' => $dc->id,
                'validateur_id'    => $s['resp']->id,
                'niveau'           => 1,
                'decision'         => $decisionN1,
                'commentaire'      => $decisionN1 === 'refuse' ? 'Période chargée' : null,
                'date_decision'    => $decisionN1 ? now() : null,
            ]);

            // Niveau 2 — RH (only if N1 approved)
            if ($s['statut'] === 'approuvee') {
                Validation::create([
                    'demande_conge_id' => $dc->id,
                    'validateur_id'    => $rh->id,
                    'niveau'           => 2,
                    'decision'         => 'approuve',
                    'commentaire'      => null,
                    'date_decision'    => now(),
                ]);
            }
        }
    }
}
