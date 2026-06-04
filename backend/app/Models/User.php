<?php

namespace App\Models;

use App\Models\Concerns\LogsActivity;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens, HasRoles, LogsActivity;

    public function logLabel(): string
    {
        return "Employé: {$this->matricule}";
    }

    protected $fillable = [
        'matricule',
        'nom',
        'prenom',
        'email',
        'telephone',
        'photo',
        'date_embauche',
        'service_id',
        'responsable_id',
        'password',
        'must_change_password',
        'actif',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'password'             => 'hashed',
        'date_embauche'        => 'date',
        'must_change_password' => 'boolean',
        'actif'                => 'boolean',
    ];

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function responsable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responsable_id');
    }

    public function subordonnes(): HasMany
    {
        return $this->hasMany(User::class, 'responsable_id');
    }

    public function demandesConge(): HasMany
    {
        return $this->hasMany(DemandeConge::class);
    }

    public function validations(): HasMany
    {
        return $this->hasMany(Validation::class, 'validateur_id');
    }

    public function pointages(): HasMany
    {
        return $this->hasMany(Pointage::class);
    }

    public function retards(): HasMany
    {
        return $this->hasMany(Retard::class);
    }

    public function absences(): HasMany
    {
        return $this->hasMany(Absence::class);
    }

    public function notificationsRh(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(LogActivite::class);
    }
}
