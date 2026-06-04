<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\LogActivite;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'Identifiants invalides',
            ]);
        }

        if (! $user->actif) {
            return response()->json(['message' => 'Compte désactivé'], 403);
        }

        $token = $user->createToken('spa')->plainTextToken;

        LogActivite::create([
            'user_id' => $user->id,
            'action'  => 'login',
            'entite'  => 'Auth',
            'details' => 'Connexion',
            'ip'      => $request->ip(),
        ]);

        return response()->json([
            'token' => $token,
            'user'  => new UserResource($user),
        ]);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function logout(Request $request): Response
    {
        LogActivite::create([
            'user_id' => $request->user()->id,
            'action'  => 'logout',
            'entite'  => 'Auth',
            'details' => 'Déconnexion',
            'ip'      => $request->ip(),
        ]);

        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Mot de passe actuel incorrect',
            ]);
        }

        $user->password = $data['password'];
        $user->must_change_password = false;
        $user->save();

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }
}
