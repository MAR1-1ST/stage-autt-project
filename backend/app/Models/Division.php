<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Division extends Model
{
    use LogsActivity;

    protected $fillable = ['nom', 'departement_id'];

    public function logLabel(): string
    {
        return $this->nom;
    }

    public function departement(): BelongsTo
    {
        return $this->belongsTo(Departement::class);
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }
}
