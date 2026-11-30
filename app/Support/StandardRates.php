<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * The studio's standard price list, read from the rate_bands and flat_rates tables.
 *
 * Returns the same shape the app used before (bands, core_subjects,
 * special_teaching_per_session, home_minimum_per_hour, arts), so the booking
 * page, the rate calculator and the admin rate page all read one source.
 * The list is loaded once per request.
 */
class StandardRates
{
    private const CACHE_KEY = 'hkat.standard-rates';

    public static function all(): array
    {
        $app = app();

        if ($app->bound(self::CACHE_KEY)) {
            return $app->make(self::CACHE_KEY);
        }

        $rates = self::load();
        $app->instance(self::CACHE_KEY, $rates);

        return $rates;
    }

    /** Forget the list loaded for this request, for example after the rates change. */
    public static function forget(): void
    {
        app()->forgetInstance(self::CACHE_KEY);
    }

    public static function get(string $key): mixed
    {
        return data_get(self::all(), $key);
    }

    private static function load(): array
    {
        $bands = DB::table('rate_bands')->orderBy('min_grade')->get()
            ->map(fn ($b) => [
                'min' => (int) $b->min_grade,
                'max' => (int) $b->max_grade,
                'regular' => (float) $b->regular_per_hour,
                'core' => (float) $b->core_per_hour,
            ])->all();

        $flat = DB::table('flat_rates')->pluck('amount', 'code')->map(fn ($v) => (float) $v);

        return [
            'bands' => $bands,
            // Which subjects count as Math / Science / English is a pricing rule, not a record.
            'core_subjects' => config('rates.core_subjects'),
            'special_teaching_per_session' => $flat->get('special_teaching_per_session', 0.0),
            'home_minimum_per_hour' => $flat->get('home_minimum_per_hour', 0.0),
            'arts' => [
                'drawing' => $flat->get('arts_drawing', 0.0),
                'painting' => $flat->get('arts_painting', 0.0),
            ],
        ];
    }
}
