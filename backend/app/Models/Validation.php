<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Validation extends Model
{
    protected $fillable = [
        'demande_conge_id',
        'validateur_id',
        'niveau',
        'decision',
        'commentaire',
        'date_decision',
    ];

    protected $casts = [
        'niveau'        => 'integer',
        'date_decision' => 'datetime',
    ];

    public function demandeConge(): BelongsTo
    {
        return $this->belongsTo(DemandeConge::class);
    }

    public function validateur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validateur_id');
    }
}
