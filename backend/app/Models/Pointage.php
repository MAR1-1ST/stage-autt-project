<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pointage extends Model
{
    protected $fillable = [
        'user_id',
        'date',
        'heure_entree',
        'heure_sortie',
    ];

    protected $casts = [
        'date'         => 'date',
        'heure_entree' => 'datetime:H:i:s',
        'heure_sortie' => 'datetime:H:i:s',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
