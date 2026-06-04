<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Departement extends Model
{
    use LogsActivity;

    protected $fillable = ['nom', 'code'];

    public function logLabel(): string
    {
        return $this->nom;
    }

    public function divisions(): HasMany
    {
        return $this->hasMany(Division::class);
    }
}
