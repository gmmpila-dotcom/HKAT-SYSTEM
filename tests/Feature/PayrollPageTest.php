<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function payrollSession(string $tutorName, float $amount, float $tip = 0): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => $tutorName]);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Kid', 'grade_level' => 'Grade 3']);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => '09:00', 'end_time' => '10:00',
        'rate_applied' => $amount, 'status' => 'pending',
    ]);
    $pay = Payment::create(['session_id' => $session->id, 'amount' => $amount, 'status' => 'paid', 'paid_at' => now()]);
    DB::table('payments')->where('id', $pay->id)->update(['tip_amount' => $tip]);
    $session->update(['status' => 'confirmed']);
    $session->update(['status' => 'completed']);

    return [$tutor, $session];
}

test('payroll lists the tutor share plus the full tip', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    [$tutor] = payrollSession('Adrique Aldana', 450, 50);

    $this->actingAs($admin)->get(route('admin.payroll.index'))->assertInertia(fn ($page) => $page
        ->component('Admin/Payroll/Index')
        ->where('tutors.0.total_owed', fn ($v) => (float) $v === 230.0));
});

test('the owner gets the whole price', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    payrollSession('Michelle Pila', 550);

    $this->actingAs($admin)->get(route('admin.payroll.index'))->assertInertia(fn ($page) => $page
        ->where('tutors.0.total_owed', fn ($v) => (float) $v === 550.0));
});

test('marking paid records a payout once and clears the list', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    [$tutor] = payrollSession('Adrique Aldana', 450);

    $this->actingAs($admin)->post(route('admin.payroll.pay', $tutor->id), ['reference' => 'GC123'])->assertSessionHasNoErrors();
    expect(DB::table('payouts')->count())->toBe(1);

    $this->actingAs($admin)->post(route('admin.payroll.pay', $tutor->id), ['reference' => 'GC124']);
    expect(DB::table('payouts')->count())->toBe(1);

    $this->actingAs($admin)->get(route('admin.payroll.index'))->assertInertia(fn ($page) => $page->has('tutors', 0));
});

test('only admins can use payroll', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);

    $this->actingAs($tutor)->get(route('admin.payroll.index'))->assertForbidden();
});