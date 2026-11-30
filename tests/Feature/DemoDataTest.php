<?php

use Illuminate\Support\Facades\DB;

test('a fresh seeded database has sample sessions in every status', function () {
    $this->seed();

    $statuses = DB::table('tutoring_sessions')->pluck('status')->unique()->sort()->values()->all();

    expect($statuses)->toBe(['cancelled', 'completed', 'confirmed', 'pending'])
        ->and(DB::table('payments')->where('status', 'paid')->count())->toBeGreaterThan(5)
        ->and(DB::table('payments')->where('status', 'pending')->count())->toBeGreaterThan(0)
        ->and(DB::table('reviews')->count())->toBeGreaterThan(0)
        ->and(DB::table('payouts')->count())->toBeGreaterThan(0)
        ->and(DB::table('progress_notes')->count())->toBeGreaterThan(0);
});

test('every sample session costs what the rate calculator charges and has one payment', function () {
    $this->seed();

    $mismatched = DB::table('tutoring_sessions as s')
        ->join('payments as p', 'p.session_id', '=', 's.id')
        ->whereColumn('p.amount', '!=', 's.rate_applied')
        ->count();

    expect($mismatched)->toBe(0)
        ->and(DB::table('payments')->count())->toBe(DB::table('tutoring_sessions')->count());
});

test('confirmed and completed sample sessions are all paid', function () {
    $this->seed();

    $unpaid = DB::table('tutoring_sessions as s')
        ->join('payments as p', 'p.session_id', '=', 's.id')
        ->whereIn('s.status', ['confirmed', 'completed'])
        ->where('p.status', '!=', 'paid')
        ->count();

    expect($unpaid)->toBe(0);
});
