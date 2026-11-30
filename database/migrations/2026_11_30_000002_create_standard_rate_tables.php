<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Moves the studio's standard price list into the database.
 *
 * rate_bands  : hourly tutorial rate per grade band (regular subjects and Math/Science/English)
 * flat_rates  : one-price items (special teaching, home-based minimum, drawing, painting)
 *
 * The starting values come from config/rates.php, the studio's published rate card.
 * Per-tutor custom rates stay in tutor_rate_cards and still override these.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rate_bands', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('min_grade')->unique();
            $table->unsignedTinyInteger('max_grade');
            $table->decimal('regular_per_hour', 8, 2);
            $table->decimal('core_per_hour', 8, 2);
            $table->timestamps();
        });

        Schema::create('flat_rates', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('label');
            $table->decimal('amount', 8, 2);
            $table->timestamps();
        });

        $now = now();

        foreach (config('rates.bands') as $band) {
            DB::table('rate_bands')->insert([
                'min_grade' => $band['min'],
                'max_grade' => $band['max'],
                'regular_per_hour' => $band['regular'],
                'core_per_hour' => $band['core'],
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $flat = [
            ['special_teaching_per_session', 'Special teaching, per session', config('rates.special_teaching_per_session')],
            ['home_minimum_per_hour', 'Home-based teaching, minimum per hour', config('rates.home_minimum_per_hour')],
            ['arts_drawing', 'Drawing, per session', config('rates.arts.drawing')],
            ['arts_painting', 'Painting, per session', config('rates.arts.painting')],
        ];

        foreach ($flat as [$code, $label, $amount]) {
            DB::table('flat_rates')->insert(['code' => $code, 'label' => $label, 'amount' => $amount, 'created_at' => $now, 'updated_at' => $now]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('flat_rates');
        Schema::dropIfExists('rate_bands');
    }
};
