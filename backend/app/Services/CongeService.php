<?php

namespace App\Services;

use App\Models\DemandeConge;
use App\Models\Notification;
use App\Models\User;
use App\Models\Validation;

class CongeService
{
    public const MAX_LEVELS = 3;

    public function buildChain(DemandeConge $demande): void
    {
        $chain = [];
        $current = $demande->user->responsable;
        $level   = 1;

        while ($current && $level <= self::MAX_LEVELS) {
            $chain[] = $current;
            $current = $current->responsable;
            $level++;
        }

        if (empty($chain)) {
            $rh = User::role('RH')->where('actif', true)->orderBy('id')->first();
            if ($rh) {
                $chain[] = $rh;
            }
        }

        foreach ($chain as $idx => $validateur) {
            Validation::create([
                'demande_conge_id' => $demande->id,
                'validateur_id'    => $validateur->id,
                'niveau'           => $idx + 1,
                'decision'         => null,
            ]);
        }

        if (!empty($chain)) {
            $this->notify(
                $chain[0],
                'Nouvelle demande à valider',
                sprintf(
                    '%s %s a soumis une demande de congé (%s, %d jours).',
                    $demande->user->prenom,
                    $demande->user->nom,
                    $demande->type,
                    $demande->nb_jours,
                ),
                'conge',
            );
        }
    }

    public function notify(User $user, string $titre, string $message, string $type): Notification
    {
        return Notification::create([
            'user_id' => $user->id,
            'titre'   => $titre,
            'message' => $message,
            'type'    => $type,
            'lu'      => false,
        ]);
    }
}
