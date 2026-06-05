<?php

namespace App\Http\Controllers;

use App\Models\Parametre;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ParametreController extends Controller
{
    public function index()
    {
        $map = Parametre::query()->pluck('valeur', 'cle');

        return response()->json(['data' => $map]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'pointage_heure_debut'   => ['sometimes', 'string', 'date_format:H:i'],
            'pointage_tolerance_min' => ['sometimes', 'integer', 'min:0', 'max:240'],
            'pointage_jours_travail' => ['sometimes', 'string', 'regex:/^[0-6](,[0-6])*$/'],
        ]);

        if ($request->has('pointage_jours_travail')) {
            $days = array_map('intval', explode(',', (string) $validated['pointage_jours_travail']));
            $unique = array_values(array_unique($days));
            sort($unique);
            $validated['pointage_jours_travail'] = implode(',', $unique);
        }

        DB::transaction(function () use ($validated) {
            foreach ($validated as $cle => $valeur) {
                Parametre::set($cle, $valeur);
            }
        });

        $map = Parametre::query()->pluck('valeur', 'cle');

        return response()->json(['data' => $map]);
    }
}
