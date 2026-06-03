<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDemandeRequest;
use App\Http\Requests\ValidationActionRequest;
use App\Http\Resources\DemandeCongeResource;
use App\Models\DemandeConge;
use App\Services\CongeService;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DemandeCongeController extends Controller
{
    public function __construct(private CongeService $conges)
    {
    }

    public function index(Request $request)
    {
        $user   = $request->user();
        $scope  = $request->query('scope', 'mine');
        $statut = $request->query('statut');

        $query = DemandeConge::query()
            ->with(['user.service', 'validations.validateur'])
            ->latest();

        if ($scope === 'mine') {
            $query->where('user_id', $user->id);
        } elseif ($scope === 'to_validate') {
            $query->whereHas('validations', function ($q) use ($user) {
                $q->where('validateur_id', $user->id)
                    ->whereNull('decision')
                    ->whereRaw('niveau = (
                        select min(niveau) from validations v2
                        where v2.demande_conge_id = validations.demande_conge_id
                          and v2.decision is null
                    )');
            });
        } elseif ($scope === 'all') {
            if (! $user->can('conges.view_all')) {
                return response()->json(['message' => 'Accès refusé'], 403);
            }
        } else {
            return response()->json(['message' => 'Portée invalide'], 422);
        }

        if ($statut) {
            $query->where('statut', $statut);
        }

        return DemandeCongeResource::collection($query->paginate(12));
    }

    public function store(StoreDemandeRequest $request)
    {
        $data = $request->validated();

        $debut = Carbon::parse($data['date_debut'])->startOfDay();
        $fin   = Carbon::parse($data['date_fin'])->startOfDay();
        $nb    = $debut->diffInDays($fin) + 1;

        $demande = DemandeConge::create([
            'user_id'    => $request->user()->id,
            'type'       => $data['type'],
            'date_debut' => $debut,
            'date_fin'   => $fin,
            'nb_jours'   => $nb,
            'motif'      => $data['motif'] ?? null,
            'statut'     => 'en_attente',
        ]);

        $demande->loadMissing('user');
        $this->conges->buildChain($demande);

        $demande->load(['user.service', 'validations.validateur']);

        return new DemandeCongeResource($demande);
    }

    public function show(Request $request, DemandeConge $conge)
    {
        $user = $request->user();
        $conge->load(['user.service', 'validations.validateur']);

        $isOwner     = $conge->user_id === $user->id;
        $isValidator = $conge->validations->contains(fn ($v) => $v->validateur_id === $user->id);

        if (! $isOwner && ! $isValidator && ! $user->can('conges.view_all')) {
            return response()->json(['message' => 'Accès refusé'], 403);
        }

        return new DemandeCongeResource($conge);
    }

    public function valider(ValidationActionRequest $request, DemandeConge $conge)
    {
        $user = $request->user();
        $current = $conge->currentValidation();

        if (! $current || $current->validateur_id !== $user->id) {
            return response()->json(['message' => 'Vous ne pouvez pas valider cette demande'], 403);
        }

        $current->update([
            'decision'      => 'approuve',
            'commentaire'   => $request->validated()['commentaire'] ?? null,
            'date_decision' => now(),
        ]);

        $conge->refresh()->loadMissing(['user', 'validations.validateur']);
        $next = $conge->currentValidation();

        if ($next) {
            $this->conges->notify(
                $next->validateur,
                'Nouvelle demande à valider',
                sprintf(
                    '%s %s — demande de congé en attente (niveau %d).',
                    $conge->user->prenom,
                    $conge->user->nom,
                    $next->niveau,
                ),
                'conge',
            );
        } else {
            $conge->update(['statut' => 'approuvee']);
            $this->conges->notify(
                $conge->user,
                'Votre demande de congé a été approuvée',
                sprintf(
                    'Votre demande du %s au %s (%d jours) a été approuvée.',
                    $conge->date_debut->toDateString(),
                    $conge->date_fin->toDateString(),
                    $conge->nb_jours,
                ),
                'conge',
            );
        }

        $conge->load(['user.service', 'validations.validateur']);

        return new DemandeCongeResource($conge);
    }

    public function refuser(ValidationActionRequest $request, DemandeConge $conge)
    {
        $user = $request->user();
        $current = $conge->currentValidation();

        if (! $current || $current->validateur_id !== $user->id) {
            return response()->json(['message' => 'Vous ne pouvez pas refuser cette demande'], 403);
        }

        $commentaire = $request->validated()['commentaire'] ?? null;

        $current->update([
            'decision'      => 'refuse',
            'commentaire'   => $commentaire,
            'date_decision' => now(),
        ]);

        $conge->update(['statut' => 'refusee']);

        $message = sprintf(
            'Votre demande du %s au %s a été refusée.',
            $conge->date_debut->toDateString(),
            $conge->date_fin->toDateString(),
        );
        if ($commentaire) {
            $message .= ' Motif : ' . $commentaire;
        }

        $this->conges->notify(
            $conge->user,
            'Votre demande de congé a été refusée',
            $message,
            'conge',
        );

        $conge->load(['user.service', 'validations.validateur']);

        return new DemandeCongeResource($conge);
    }

    public function annuler(Request $request, DemandeConge $conge)
    {
        if ($conge->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Accès refusé'], 403);
        }
        if ($conge->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette demande ne peut plus être annulée'], 422);
        }

        $conge->update(['statut' => 'annulee']);
        $conge->load(['user.service', 'validations.validateur']);

        return new DemandeCongeResource($conge);
    }
}
