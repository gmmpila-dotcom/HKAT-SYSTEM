<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

function exportSession(string $status = 'pending'): Payment
{
    $parent = User::factory()->create(['role' => 'parent', 'name' => 'Juan Dela Cruz']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Ana Tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Niño', 'grade_level' => 'Grade 3']);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => '09:00', 'end_time' => '10:00',
        'rate_applied' => 250, 'status' => 'pending',
    ]);

    return Payment::create(['session_id' => $session->id, 'amount' => 250, 'status' => $status]);
}

test('the database trigger records every payment status change', function () {
    $payment = exportSession();

    $payment->update(['status' => 'paid', 'paid_at' => now()]);
    $payment->update(['amount' => 300]); // not a status change, so no new row
    DB::table('payments')->where('id', $payment->id)->update(['status' => 'failed']); // works outside the app's models too

    $history = DB::table('payment_status_history')->where('payment_id', $payment->id)->orderBy('id')->get(['old_status', 'new_status']);

    expect($history->map(fn ($h) => [$h->old_status, $h->new_status])->all())
        ->toBe([[null, 'pending'], ['pending', 'paid'], ['paid', 'failed']]);
});

test('an admin can download a full database backup as SQL', function () {
    exportSession();
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->get(route('admin.backup.database'))->assertOk();
    $sql = $response->streamedContent();

    expect($response->headers->get('content-disposition'))->toContain('attachment')->toContain('.sql')
        ->and($sql)->toContain('CREATE TABLE "payments"')
        ->and($sql)->toContain('CREATE TRIGGER payments_status_changed')
        ->and($sql)->toContain('INSERT INTO "users"')
        ->and($sql)->not->toContain('INSERT INTO "sessions"');
});

test('the SQL export can rebuild the database', function () {
    exportSession('paid');
    $sql = \App\Support\SqlExport::toString();

    $copy = new PDO('sqlite::memory:');
    $copy->exec($sql);

    expect((int) $copy->query('select count(*) from payments')->fetchColumn())->toBe(1)
        ->and($copy->query("select name from sqlite_master where type = 'trigger'")->fetchAll(PDO::FETCH_COLUMN))
        ->toContain('payments_status_created', 'payments_status_changed');
});

test('an admin can export sessions and payments as CSV', function () {
    exportSession();
    $admin = User::factory()->create(['role' => 'admin']);

    $sessions = $this->actingAs($admin)->get(route('admin.exports.sessions'))->assertOk()->streamedContent();
    $payments = $this->actingAs($admin)->get(route('admin.exports.payments'))->assertOk()->streamedContent();

    expect($sessions)->toContain('Session ID,Date,Start')->toContain('Niño')->toContain('Ana Tutor')
        ->and($payments)->toContain('Payment ID,Session ID')->toContain('Juan Dela Cruz')->toContain('pending');
});

test('only admins can download backups and exports', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)->get(route('admin.backup.database'))->assertForbidden();
    $this->actingAs($parent)->get(route('admin.exports.sessions'))->assertForbidden();
    $this->actingAs($parent)->get(route('admin.exports.payments'))->assertForbidden();
});

test('the export command saves a .sql file', function () {
    exportSession();
    $path = 'storage/framework/testing/hkat-export-test.sql';

    expect(Artisan::call('hkat:export-sql', ['path' => $path]))->toBe(0);
    expect(file_get_contents(base_path($path)))->toContain('CREATE TABLE "payments"');

    @unlink(base_path($path));
});
