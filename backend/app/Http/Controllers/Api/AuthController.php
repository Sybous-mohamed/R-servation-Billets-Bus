<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class AuthController extends Controller
{
    // 1. REGISTER
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => [
                'required',
                'confirmed',
                Password::min(8),
            ],
        ]);

        $user = User::create($data);

        Auth::login($user);

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Compte créé avec succès',
            'user' => $user->only([
                'id', 'name', 'email', 'role'
            ]),
        ], 201);
    }

    // 2. LOGIN
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $valid = Auth::attempt([
            'email' => $data['email'],
            'password' => $data['password'],
            'status' => 'active',
        ]);

        if (!$valid) {
            throw ValidationException::withMessages([
                'email' => ['Email ou mot de passe incorrect.'],
            ]);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Connexion réussie',
            'user' => $request->user()->only([
                'id', 'name', 'email', 'role'
            ]),
        ]);
    }

    // 3. GET CURRENT USER
    public function me(Request $request)
{
    $user = $request->user();

    return response()->json([
        'user' => array_merge(
            $user->only([
                'id',
                'name',
                'email',
                'phone',
                'role',
                'status',
            ]),
            [
                'avatar_url' => $this->avatarUrl($user),
            ]
        ),
    ]);
}

    // 4. LOGOUT
    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Déconnexion réussie',
        ]);
    }


    public function updateProfile(
        Request $request
    ): \Illuminate\Http\JsonResponse {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user = $request->user();

        $user->update($data);

        return response()->json([
            'message' => 'Profil mis à jour avec succès.',
            'data' => [
                'user' => $user->fresh(),
            ],
        ]);
    }


    // UPLOAD / CHANGE PHOTO
    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => [
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],
        ]);

        $user = $request->user();
        $oldPath = $user->avatar_path;

        $path = $request->file('avatar')
            ->store('avatars', 'public');

        if (!$path) {
            return response()->json([
                'message' => "Impossible d'enregistrer la photo.",
            ], 500);
        }

        $user->avatar_path = $path;
        $user->save();

        if ($oldPath && $oldPath !== $path) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Photo de profil mise à jour.',
            'avatar_url' => Storage::disk('public')->url($path),
        ]);
    }

    // DELETE PHOTO
    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        $oldPath = $user->avatar_path;

        $user->avatar_path = null;
        $user->save();

        if ($oldPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Photo de profil supprimée.',
            'avatar_url' => null,
        ]);
    }

    // URL PHOTO
    private function avatarUrl(User $user): ?string
    {
        return $user->avatar_path
            ? Storage::disk('public')->url($user->avatar_path)
            : null;
    }
}
