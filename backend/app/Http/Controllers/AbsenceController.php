<?php

namespace App\Http\Controllers;

use App\Http\Resources\AbsenceResource;
use App\Models\Absence;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AbsenceController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Absence::query()->with('user');

        if ($user->hasRole('Employe')) {
            $query->where('user_id', $user->id);
        } elseif ($user->hasRole('Responsable') && ! $user->hasAnyRole(['Admin', 'RH'])) {
            $ids = $user->subordonnes()->pluck('id')->push($user->id);
            $query->whereIn('user_id', $ids);
        }

        if ($date = $request->query('date')) {
            $query->whereDate('date', $date);
        }
        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        $query->orderByDesc('date')->orderByDesc('id');

        return AbsenceResource::collection($query->paginate(15));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'date'    => ['required', 'date'],
            'type'    => ['required', Rule::in(['justifiee', 'non_justifiee'])],
            'motif'   => ['nullable', 'string', 'max:255'],
        ]);

        $absence = Absence::firstOrNew([
            'user_id' => $data['user_id'],
            'date'    => $data['date'],
        ]);
        $absence->type  = $data['type'];
        $absence->motif = $data['motif'] ?? null;
        $absence->save();

        $absence->load('user');

        return new AbsenceResource($absence);
    }

    public function justifier(Request $request, Absence $absence)
    {
        $data = $request->validate([
            'motif' => ['required', 'string', 'max:255'],
        ]);

        $absence->update([
            'type'  => 'justifiee',
            'motif' => $data['motif'],
        ]);
        $absence->load('user');

        return new AbsenceResource($absence);
    }
}
