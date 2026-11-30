<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

function paidOutSession(): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Kid', 'grade_level' => 'Grade 3']);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => '09:00', 'end_time' => '10:00',
        'rate_applied' => 250, 'status' => 'completed',
    ]);
    Payment::create(['session_id' => $session->id, 'amount' => 250, 'status' => 'paid', 'paid_at' => now()]);
    DB::table('payouts')->insert(['session_id' => $session->id, 'tutor_id' => $tutor->id, 'tutor_amount' => 100, 'paid_at' => now(), 'created_at' => now(), 'updated_at' => now()]);

    return [$tutor, $session, $student];
}

test('payouts are linked to their session and tutor by foreign keys', function () {
    $keys = collect(DB::select('PRAGMA foreign_key_list(payouts)'))->mapWithKeys(fn ($k) => [$k->from => $k->table]);

    expect($keys->get('session_id'))->toBe('tutoring_sessions')
        ->and($keys->get('tutor_id'))->toBe('users');
});

test('a payout cannot point to a session that does not exist', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);

    expect(fn () => DB::table('payouts')->insert(['session_id' => 999999, 'tutor_id' => $tutor->id, 'tutor_amount' => 100]))
        ->toThrow(QueryException::class);
});

test('a session or tutor that was paid out cannot be deleted', function () {
    [$tutor, $session] = paidOutSession();

    expect(fn () => $session->delete())->toThrow(QueryException::class)
        ->and(fn () => $tutor->delete())->toThrow(QueryException::class);

    expect(DB::table('payouts')->count())->toBe(1);
});

test('the busiest columns are indexed', function () {
    $indexed = fn (string $table) => collect(DB::select("PRAGMA index_list($table)"))
        ->flatMap(fn ($i) => collect(DB::select("PRAGMA index_info({$i->name})"))->pluck('name'))
        ->unique();

    expect($indexed('tutoring_sessions'))->toContain('tutor_id', 'student_profile_id', 'status', 'session_date')
        ->and($indexed('payments'))->toContain('session_id', 'status')
        ->and($indexed('student_profiles'))->toContain('parent_id');
});

test('the unused applications table is gone', function () {
    expect(Schema::hasTable('applications'))->toBeFalse();
});
