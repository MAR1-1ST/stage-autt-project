<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'matricule'            => fake()->unique()->numerify('MAT####'),
            'nom'                  => fake()->lastName(),
            'prenom'               => fake()->firstName(),
            'email'                => fake()->unique()->safeEmail(),
            'telephone'            => fake()->optional()->phoneNumber(),
            'photo'                => null,
            'date_embauche'        => fake()->optional()->dateTimeBetween('-10 years'),
            'service_id'           => null,
            'responsable_id'       => null,
            'password'             => static::$password ??= Hash::make('password'),
            'must_change_password' => true,
            'actif'                => true,
            'remember_token'       => Str::random(10),
        ];
    }
}
