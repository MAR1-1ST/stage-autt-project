<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pointage extends Model
{
    use LogsActivity;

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
