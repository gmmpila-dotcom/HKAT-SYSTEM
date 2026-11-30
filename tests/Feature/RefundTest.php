<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function refundCase(string $sessionStatus = 'cancelled', string $paymentStatus = 'paid'): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => 'Grade 7']);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'English', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => '16:00', 'end_time' => '17:00',
        'rate_applied' => 400, 'status' => 'pending',
    ]);
    $payment = Payment::create(['session_id' => $session->id, 'amount' => 400, 'status' => $paymentStatus, 'paid_at' => $paymentStatus === 'paid' ? now() : null]);
    DB::table('tutoring_sessions')->where('id', $session->id)->update(['status' => $sessionStatus]);

    return [$parent, $payment->fresh()];
}

test('an admin can mark a cancelled paid session as refunded and the parent is told', function () {
    [$parent, $payment] = refundCase();
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->patch(route('admin.payments.refund', $payment), ['reference' => 'GC-778899'])
        ->assertSessionHasNoErrors();

    $payment->refresh();
    expect($payment->refunded_at)->not->toBeNull()
        ->and($payment->refund_reference)->toBe('GC-778899')
        ->and($parent->notifications()->count())->toBe(1);
});

test('a refund needs a reference and a cancelled, paid session', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    [, $cancelledPaid] = refundCase();
    $this->actingAs($admin)->patch(route('admin.payments.refund', $cancelledPaid), ['reference' => ''])->assertSessionHasErrors('reference');

    [, $notCancelled] = refundCase('confirmed', 'paid');
    $this->actingAs($admin)->patch(route('admin.payments.refund', $notCancelled), ['reference' => 'X'])->assertSessionHasErrors('payment');

    [, $unpaid] = refundCase('cancelled', 'pending');
    $this->actingAs($admin)->patch(route('admin.payments.refund', $unpaid), ['reference' => 'X'])->assertSessionHasErrors('payment');

    expect(Payment::whereNotNull('refunded_at')->count())->toBe(0);
});

test('a payment cannot be refunded twice', function () {
    [, $payment] = refundCase();
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->patch(route('admin.payments.refund', $payment), ['reference' => 'GC-1']);
    $this->actingAs($admin)->patch(route('admin.payments.refund', $payment), ['reference' => 'GC-2'])->assertSessionHasErrors('payment');

    expect($payment->fresh()->refund_reference)->toBe('GC-1');
});

test('only admins can record refunds', function () {
    [$parent, $payment] = refundCase();

    $this->actingAs($parent)->patch(route('admin.payments.refund', $payment), ['reference' => 'X'])->assertForbidden();
});

test('refunded payments are not counted as revenue in Reports', function () {
    [, $payment] = refundCase();
    $admin = User::factory()->create(['role' => 'admin']);

    $before = fn () => collect($this->actingAs($admin)->get(route('admin.reports.index'))->viewData('page')['props']['revenue']['series'])
        ->sum(fn ($s) => array_sum($s['values']));

    expect((float) $before())->toBe(400.0);

    $this->actingAs($admin)->patch(route('admin.payments.refund', $payment), ['reference' => 'GC-5']);

    expect((float) $before())->toBe(0.0);
});

test('the parent dashboard gets each payment refund date', function () {
    [$parent, $payment] = refundCase();
    DB::table('payments')->where('id', $payment->id)->update(['refunded_at' => now()]);

    $this->actingAs($parent)->get(route('parent.dashboard'))
        ->assertInertia(fn ($page) => $page->where('sessions.0.payment.refunded_at', fn ($v) => $v !== null));
});
