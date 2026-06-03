<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDepartementRequest;
use App\Http\Requests\UpdateDepartementRequest;
use App\Http\Resources\DepartementResource;
use App\Models\Departement;

class DepartementController extends Controller
{
    public function index()
    {
        $departements = Departement::withCount('divisions')
            ->orderBy('nom')
            ->get();

        return DepartementResource::collection($departements);
    }

    public function store(StoreDepartementRequest $request)
    {
        $departement = Departement::create($request->validated());
        $departement->loadCount('divisions');

        return new DepartementResource($departement);
    }

    public function show(Departement $departement)
    {
        $departement->loadCount('divisions');

        return new DepartementResource($departement);
    }

    public function update(UpdateDepartementRequest $request, Departement $departement)
    {
        $departement->update($request->validated());
        $departement->loadCount('divisions');

        return new DepartementResource($departement);
    }

    public function destroy(Departement $departement)
    {
        if ($departement->divisions()->exists()) {
            return response()->json([
                'message' => "Impossible de supprimer ce département : il contient des divisions.",
            ], 409);
        }

        $departement->delete();

        return response()->noContent();
    }
}
