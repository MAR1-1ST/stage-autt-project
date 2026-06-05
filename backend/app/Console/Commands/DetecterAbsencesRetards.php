<?php

namespace App\Console\Commands;

use App\Models\Absence;
use App\Models\Parametre;
use App\Models\Pointage;
use App\Models\Retard;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('pointage:analyser {--date= : Date à analyser (Y-m-d), défaut: hier}')]
#[Description('Analyse les pointages et crée/maj les retards et absences pour la date donnée.')]
class DetecterAbsencesRetards extends Command
{
    public function handle(): int
    {
        $dateOpt = $this->option('date');
        $date    = $dateOpt
            ? Carbon::parse($dateOpt)->startOfDay()
            : now()->subDay()->startOfDay();

        $joursTravailRaw = Parametre::get(
            'pointage_jours_travail',
            implode(',', (array) config('pointage.jours_travail', [1, 2, 3, 4, 5])),
        );
        $joursTravail = array_values(array_filter(
            array_map('intval', explode(',', (string) $joursTravailRaw)),
            fn ($d) => $d >= 0 && $d <= 6,
        ));
        if (! in_array($date->dayOfWeek, $joursTravail, true)) {
            $this->info(sprintf(
                'Jour non travaillé (%s), aucune analyse.',
                $date->toDateString(),
            ));
            return self::SUCCESS;
        }

        $heureDebut   = Parametre::get('pointage_heure_debut', config('pointage.heure_debut', '08:30'));
        $tolerance    = (int) Parametre::get('pointage_tolerance_min', config('pointage.tolerance_min', 15));
        $seuilRetard  = Carbon::parse($date->toDateString() . ' ' . $heureDebut)
            ->addMinutes($tolerance);

        $retardsCount  = 0;
        $absencesCount = 0;

        $users = User::where('actif', true)->get();

        foreach ($users as $user) {
            $pointage = Pointage::where('user_id', $user->id)
                ->whereDate('date', $date->toDateString())
                ->first();

            if ($pointage && $pointage->heure_entree) {
                // L'employé est venu -> pas d'absence.
                Absence::where('user_id', $user->id)
                    ->whereDate('date', $date->toDateString())
                    ->delete();

                $heureEntree = Carbon::parse(
                    $date->toDateString() . ' ' . $pointage->heure_entree->format('H:i:s')
                );

                if ($heureEntree->gt($seuilRetard)) {
                    $dureeMin = (int) round(abs($seuilRetard->diffInMinutes($heureEntree)));
                    $retard   = Retard::where('user_id', $user->id)
                        ->whereDate('date', $date->toDateString())
                        ->first();

                    if (! $retard) {
                        Retard::create([
                            'user_id'   => $user->id,
                            'date'      => $date->toDateString(),
                            'duree_min' => $dureeMin,
                            'justifie'  => false,
                        ]);
                        $retardsCount++;
                    } elseif (! $retard->justifie) {
                        $retard->update(['duree_min' => $dureeMin]);
                    }
                } else {
                    Retard::where('user_id', $user->id)
                        ->whereDate('date', $date->toDateString())
                        ->where('justifie', false)
                        ->delete();
                }
            } else {
                // Aucun pointage -> absence non justifiée (sauf si déjà justifiée manuellement).
                $absence = Absence::where('user_id', $user->id)
                    ->whereDate('date', $date->toDateString())
                    ->first();

                if (! $absence) {
                    Absence::create([
                        'user_id' => $user->id,
                        'date'    => $date->toDateString(),
                        'type'    => 'non_justifiee',
                    ]);
                    $absencesCount++;
                }
                // Si une absence existe (justifiée ou non), on ne touche pas.
            }
        }

        $this->info(sprintf(
            'Analyse %s : %d retard(s) créé(s), %d absence(s) créée(s).',
            $date->toDateString(),
            $retardsCount,
            $absencesCount,
        ));

        return self::SUCCESS;
    }
}
