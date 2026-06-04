<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Retard extends Model
{
    use LogsActivity;

    protected $fillable = [
        'user_id',
        'date',
        'duree_min',
        'justifie',
    ];

    protected $casts = [
        'date'      => 'date',
        'duree_min' => 'integer',
        'justifie'  => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
