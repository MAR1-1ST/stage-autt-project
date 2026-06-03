<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreServiceRequest;
use App\Http\Requests\UpdateServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    public function index(Request $request)
    {
        $services = Service::with('division')
            ->withCount('users')
            ->when($request->filled('division_id'), function ($query) use ($request) {
                $query->where('division_id', $request->integer('division_id'));
            })
            ->when($request->filled('departement_id'), function ($query) use ($request) {
                $query->whereHas('division', function ($q) use ($request) {
                    $q->where('departement_id', $request->integer('departement_id'));
                });
            })
            ->orderBy('nom')
            ->get();

        return ServiceResource::collection($services);
    }

    public function store(StoreServiceRequest $request)
    {
        $service = Service::create($request->validated());
        $service->loadCount('users');

        return new ServiceResource($service);
    }

    public function show(Service $service)
    {
        $service->loadCount('users');

        return new ServiceResource($service);
    }

    public function update(UpdateServiceRequest $request, Service $service)
    {
        $service->update($request->validated());
        $service->loadCount('users');

        return new ServiceResource($service);
    }

    public function destroy(Service $service)
    {
        if ($service->users()->exists()) {
            return response()->json([
                'message' => "Impossible de supprimer ce service : il contient des employés.",
            ], 409);
        }

        $service->delete();

        return response()->noContent();
    }
}
