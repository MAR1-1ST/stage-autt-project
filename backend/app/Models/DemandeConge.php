<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DemandeConge extends Model
{
    use LogsActivity;

    public function logLabel(): string
    {
        return "Congé #{$this->id} ({$this->statut})";
    }

    protected $fillable = [
        'user_id',
        'type',
        'date_debut',
        'date_fin',
        'nb_jours',
        'motif',
        'statut',
    ];

    protected $casts = [
        'date_debut' => 'date',
        'date_fin'   => 'date',
        'nb_jours'   => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function validations(): HasMany
    {
        return $this->hasMany(Validation::class);
    }

    public function currentValidation(): ?Validation
    {
        return $this->validations()
            ->whereNull('decision')
            ->orderBy('niveau')
            ->first();
    }
}
