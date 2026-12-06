<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutorCredential;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

function adminPayment(string $paymentStatus = 'pending', string $sessionStatus = 'pending', float $amount = 400, string $start = '16:00', string $end = '17:00'): Payment
{
    $parent = User::factory()->create(['role' => 'parent', 'name' => 'Paying Parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => '7']);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'English', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => $start, 'end_time' => $end,
        'rate_applied' => $amount, 'status' => 'pending',
    ]);
    $payment = Payment::create(['session_id' => $session->id, 'amount' => $amount, 'status' => $paymentStatus, 'paid_at' => $paymentStatus === 'paid' ? now() : null]);
    DB::table('tutoring_sessions')->where('id', $session->id)->update(['status' => $sessionStatus]);

    return $payment->fresh();
}

test('marking a payment paid records who marked it', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $payment = adminPayment();

    $this->actingAs($admin)->patch(route('admin.payments.mark-paid', $payment))->assertSessionHasNoErrors();

    $row = DB::table('payments')->where('id', $payment->id)->first();
    expect($row->status)->toBe('paid')
        ->and($row->paid_at)->not->toBeNull()
        ->and($row->method_label)->toBe('Marked paid by admin');
});

test('a payment that is not unpaid cannot be marked paid again', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $payment = adminPayment('paid');
    DB::table('payments')->where('id', $payment->id)->update(['paid_at' => '2026-01-01 08:00:00', 'method_label' => 'GCash']);

    $this->actingAs($admin)->patch(route('admin.payments.mark-paid', $payment))->assertSessionHasErrors('payment');

    $row = DB::table('payments')->where('id', $payment->id)->first();
    expect(substr((string) $row->paid_at, 0, 10))->toBe('2026-01-01')
        ->and($row->method_label)->toBe('GCash');
});

test('payment rows carry the refund date, parent and the price saved at booking', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $payment = adminPayment('paid', 'cancelled', 600, '09:00', '11:00');
    DB::table('payments')->where('id', $payment->id)->update(['refunded_at' => now(), 'refund_reference' => 'GC-1']);

    $this->actingAs($admin)
        ->get(route('admin.payments.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Payments/Index')
            ->where('payments.0.refunded_at', fn ($v) => $v !== null)
            ->where('payments.0.refund_reference', 'GC-1')
            ->where('payments.0.parent', 'Paying Parent')
            ->where('payments.0.rate', fn ($v) => (float) $v === 300.0));
});

test('refunded payments are left out of the dashboard revenue', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    adminPayment('paid', 'completed', 500);
    $refunded = adminPayment('paid', 'cancelled', 300);
    DB::table('payments')->where('id', $refunded->id)->update(['refunded_at' => now()]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('stats.revenueMonth', fn ($v) => (float) $v === 500.0));
});

test('the dashboard counts only students with recent or upcoming sessions as active', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    adminPayment();
    $parent = User::factory()->create(['role' => 'parent']);
    StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Idle', 'grade_level' => '3']);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.activeStudents', 1)
            ->where('stats.totalStudents', 2));
});

test('recent payouts are grouped into one row per payout', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Ana Tutor']);
    foreach ([1, 2] as $i) {
        $session = adminPayment('paid', 'completed')->session;
        DB::table('payouts')->insert([
            'session_id' => $session->id, 'tutor_id' => $tutor->id, 'tutor_amount' => 160, 'reference' => 'GC-9',
            'paid_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    $this->actingAs($admin)
        ->get(route('admin.payroll.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('history', 1)
            ->where('history.0.name', 'Ana Tutor')
            ->where('history.0.sessions', 2)
            ->where('history.0.total', fn ($v) => (float) $v === 320.0));
});

test('the tutor directory sends bio, credentials and weekly availability for the details pop-up', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $user = User::factory()->create(['role' => 'tutor']);
    $profile = TutorProfile::create(['user_id' => $user->id, 'is_verified' => false, 'bio' => 'Loves fractions.']);
    DB::table('tutor_profiles')->where('id', $profile->id)->update(['availability' => json_encode(['mon' => ['09:00', '10:00']])]);
    TutorCredential::create(['tutor_profile_id' => $profile->id, 'type' => 'certification', 'title' => 'LET Passer']);

    $this->actingAs($admin)
        ->get(route('admin.tutors.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('tutors.0.bio', 'Loves fractions.')
            ->where('tutors.0.credentials.0.title', 'LET Passer')
            ->where('tutors.0.weekly_availability.mon', ['09:00', '10:00'])
            ->where('tutors.0.weekly_availability.tue', []));
});

test('the old add-tutor page is gone', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // /admin/tutors/create now matches no page (only PATCH/DELETE use /admin/tutors/{id}).
    $this->actingAs($admin)->get('/admin/tutors/create')->assertStatus(405);
});
