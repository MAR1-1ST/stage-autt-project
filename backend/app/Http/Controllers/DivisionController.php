<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDivisionRequest;
use App\Http\Requests\UpdateDivisionRequest;
use App\Http\Resources\DivisionResource;
use App\Models\Division;
use Illuminate\Http\Request;

class DivisionController extends Controller
{
    public function index(Request $request)
    {
        $divisions = Division::with('departement')
            ->withCount('services')
            ->when($request->filled('departement_id'), function ($query) use ($request) {
                $query->where('departement_id', $request->integer('departement_id'));
            })
            ->orderBy('nom')
            ->get();

        return DivisionResource::collection($divisions);
    }

    public function store(StoreDivisionRequest $request)
    {
        $division = Division::create($request->validated());
        $division->loadCount('services');

        return new DivisionResource($division);
    }

    public function show(Division $division)
    {
        $division->loadCount('services');

        return new DivisionResource($division);
    }

    public function update(UpdateDivisionRequest $request, Division $division)
    {
        $division->update($request->validated());
        $division->loadCount('services');

        return new DivisionResource($division);
    }

    public function destroy(Division $division)
    {
        if ($division->services()->exists()) {
            return response()->json([
                'message' => "Impossible de supprimer cette division : elle contient des services.",
            ], 409);
        }

        $division->delete();

        return response()->noContent();
    }
}
