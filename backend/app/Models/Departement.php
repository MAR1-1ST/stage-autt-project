<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Departement extends Model
{
    protected $fillable = ['nom', 'code'];

    public function divisions(): HasMany
    {
        return $this->hasMany(Division::class);
    }
}
