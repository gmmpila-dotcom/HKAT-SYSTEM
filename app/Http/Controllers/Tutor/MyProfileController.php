<?php

namespace App\Http\Controllers\Tutor;

use App\Http\Controllers\Controller;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MyProfileController extends Controller
{
    private const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

    private const MAX_PORTFOLIO = 12;

    public function show(Request $request): Response
    {
        $user = $this->tutor($request);
        $profile = TutorProfile::firstOrCreate(['user_id' => $user->id]);

        $reviews = TutoringSession::with(['review', 'studentProfile.parent:id,name'])
            ->where('tutor_id', $user->id)
            ->whereHas('review')
            ->get()
            ->map(fn ($session) => [
                'id' => $session->review->id,
                'name' => $session->studentProfile?->parent?->name ?? 'Parent',
                'rating' => (int) $session->review->rating,
                'comment' => $session->review->comment,
                'date' => $session->review->created_at?->toDateString(),
            ])
            ->sortByDesc('date')
            ->values();

        return Inertia::render('Tutor/EditProfile', [
            'profile' => [
                'id' => $profile->id,
                'name' => $user->name,
                'email' => $user->email,
                'photo' => $profile->photo_path,
                'credential' => $profile->credential,
                'bio' => $profile->bio,
                'years_experience' => $profile->years_experience,
                'specializations' => $profile->specializations ?? [],
                'credentials' => $profile->credentials()->get()->map->toCard()->values(),
                'verified' => (bool) $profile->is_verified,
                'availability' => $this->week($profile->availability),
                'portfolio' => $this->readJson($profile->portfolio),
            ],
            'reviews' => $reviews,
            'rating' => [
                'average' => $reviews->count() > 0 ? round((float) $reviews->avg('rating'), 1) : null,
                'count' => $reviews->count(),
            ],
        ]);
    }

    public function updateAvailability(Request $request): RedirectResponse
    {
        $user = $this->tutor($request);

        $validated = $request->validate([
            'availability' => ['required', 'array'],
            'availability.*' => ['nullable', 'array', 'max:24'],
            'availability.*.*' => ['required', 'date_format:H:i'],
        ]);

        $clean = [];
        foreach (self::DAYS as $day) {
            $clean[$day] = collect($validated['availability'][$day] ?? [])->unique()->sort()->values()->all();
        }

        $this->save($user->id, ['availability' => json_encode($clean)]);

        return redirect()->route('tutor.profile.edit')->with('status', 'availability-updated');
    }

    /** A new profile photo replaces the old one, which is deleted. */
    public function updatePhoto(Request $request): RedirectResponse
    {
        $user = $this->tutor($request);

        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ], [
            'photo.required' => 'Choose a photo to upload.',
            'photo.image' => 'The photo must be a JPG, PNG or WebP image.',
            'photo.mimes' => 'The photo must be a JPG, PNG or WebP image.',
            'photo.max' => 'This photo is too big. The limit is 4 MB.',
        ]);

        $profile = TutorProfile::firstOrCreate(['user_id' => $user->id]);

        // Stored like portfolio images: a public file under /images.
        $directory = public_path('images/tutors');
        if (! is_dir($directory)) {
            mkdir($directory, 0775, true);
        }

        $file = $request->file('photo');
        $name = $user->id.'-'.Str::random(12).'.'.strtolower($file->extension() ?: $file->getClientOriginalExtension());
        $file->move($directory, $name);

        $this->deletePublicFile($profile->photo_path, '/images/tutors/');
        $this->save($user->id, ['photo_path' => '/images/tutors/'.$name]);

        return redirect()->route('tutor.profile.edit')->with('status', 'Profile photo updated.');
    }

    public function storePortfolio(Request $request): RedirectResponse
    {
        $user = $this->tutor($request);

        $validated = $request->validate([
            'image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'title' => ['nullable', 'string', 'max:80'],
            'tag' => ['nullable', 'string', 'max:40'],
        ]);

        $profile = TutorProfile::firstOrCreate(['user_id' => $user->id]);
        $items = $this->readJson($profile->portfolio);

        if (count($items) >= self::MAX_PORTFOLIO) {
            throw ValidationException::withMessages([
                'image' => 'You can keep up to '.self::MAX_PORTFOLIO.' portfolio images. Remove one first.',
            ]);
        }

        $directory = public_path('images/portfolio');
        if (! is_dir($directory)) {
            mkdir($directory, 0775, true);
        }

        $file = $request->file('image');
        $name = $user->id.'-'.Str::random(12).'.'.strtolower($file->getClientOriginalExtension());
        $file->move($directory, $name);

        $items[] = [
            'path' => '/images/portfolio/'.$name,
            'title' => $validated['title'] ?? null,
            'tag' => $validated['tag'] ?? null,
        ];

        $this->save($user->id, ['portfolio' => json_encode(array_values($items))]);

        return redirect()->route('tutor.profile.edit')->with('status', 'portfolio-updated');
    }

    public function destroyPortfolio(Request $request, int $index): RedirectResponse
    {
        $user = $this->tutor($request);
        $profile = TutorProfile::firstOrCreate(['user_id' => $user->id]);
        $items = $this->readJson($profile->portfolio);

        if (! isset($items[$index])) {
            abort(404);
        }

        $this->deletePublicFile($items[$index]['path'] ?? null, '/images/portfolio/');

        array_splice($items, $index, 1);
        $this->save($user->id, ['portfolio' => json_encode(array_values($items))]);

        return redirect()->route('tutor.profile.edit')->with('status', 'portfolio-updated');
    }

    /** Deletes an uploaded file, but only one inside the expected public folder. */
    private function deletePublicFile(mixed $path, string $folder): void
    {
        if (! is_string($path) || ! str_starts_with($path, $folder) || str_contains($path, '..')) {
            return;
        }

        $full = public_path(ltrim($path, '/'));
        if (is_file($full)) {
            @unlink($full);
        }
    }

    private function tutor(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'tutor') {
            abort(403);
        }

        return $user;
    }

    private function save(int $userId, array $values): void
    {
        DB::table('tutor_profiles')->where('user_id', $userId)->update($values + ['updated_at' => now()]);
    }

    private function readJson($value): array
    {
        if (is_array($value)) {
            return $value;
        }

        $decoded = json_decode((string) $value, true);

        return is_array($decoded) ? $decoded : [];
    }

    private function week($raw): array
    {
        $data = $this->readJson($raw);
        $week = [];

        foreach (self::DAYS as $day) {
            $week[$day] = array_values(array_filter((array) ($data[$day] ?? []), 'is_string'));
        }

        return $week;
    }
}
