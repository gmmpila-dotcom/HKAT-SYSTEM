<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Certifications & experiences move from a JSON list inside tutor_profiles
 * into their own table, so tutors can add, edit and remove them and each
 * row is linked to its tutor by a foreign key. Existing items are copied over.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tutor_credentials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tutor_profile_id')->constrained('tutor_profiles')->cascadeOnDelete();
            $table->enum('type', ['certification', 'experience', 'education', 'award']);
            $table->string('title');
            $table->string('organization')->nullable();
            $table->string('period', 60)->nullable();
            $table->text('details')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index('tutor_profile_id');
        });

        $now = now();
        foreach (DB::table('tutor_profiles')->whereNotNull('experience')->get(['id', 'experience']) as $profile) {
            $items = json_decode((string) $profile->experience, true);
            if (! is_array($items)) {
                continue;
            }

            foreach (array_values($items) as $order => $item) {
                $row = self::fromLegacy($item);
                if ($row['title'] === '') {
                    continue;
                }
                DB::table('tutor_credentials')->insert($row + [
                    'tutor_profile_id' => $profile->id,
                    'sort_order' => $order,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->dropColumn('experience');
        });
    }

    public function down(): void
    {
        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->json('experience')->nullable()->after('categories');
        });

        foreach (DB::table('tutor_credentials')->orderBy('sort_order')->get()->groupBy('tutor_profile_id') as $profileId => $rows) {
            $items = $rows->map(fn ($r) => array_filter([
                'type' => $r->type === 'experience' ? 'work' : $r->type,
                'title' => $r->title,
                'subtitle' => implode(' · ', array_filter([$r->organization, $r->period])) ?: null,
                'detail' => $r->details,
            ]))->values()->all();

            DB::table('tutor_profiles')->where('id', $profileId)->update(['experience' => json_encode($items)]);
        }

        Schema::dropIfExists('tutor_credentials');
    }

    /** One old JSON item: {type, title, subtitle: "Organization · 2021 – Present", detail}. */
    private static function fromLegacy($item): array
    {
        if (is_string($item)) {
            return ['type' => 'experience', 'title' => trim($item), 'organization' => null, 'period' => null, 'details' => null];
        }

        $type = strtolower((string) ($item['type'] ?? ''));
        $type = match ($type) {
            'certification', 'education', 'award' => $type,
            default => 'experience',
        };

        $parts = array_values(array_filter(array_map('trim', explode('·', (string) ($item['subtitle'] ?? '')))));
        $period = null;
        if ($parts && preg_match('/\d{4}/', end($parts))) {
            $period = array_pop($parts);
        }

        return [
            'type' => $type,
            'title' => trim((string) ($item['title'] ?? '')),
            'organization' => $parts ? implode(' · ', $parts) : null,
            'period' => $period ? mb_substr($period, 0, 60) : null,
            'details' => $item['detail'] ?? null,
        ];
    }
};
