<?php

namespace Database\Seeders;

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use App\Support\PayrollCalculator;
use App\Support\RateCalculator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Sample sessions so a fresh database (php artisan migrate --seed) has something to show:
 * past and upcoming sessions in every status, payments (paid by GCash, BPI or cash,
 * and some still unpaid), tips, one payroll payout, reviews and progress notes.
 * Dates are relative to today, so the dashboards and Reports always have recent data.
 * Prices come from the real rate calculator, the same way a booking does.
 */
class DemoSessionsSeeder extends Seeder
{
    public function run(): void
    {
        $students = StudentProfile::whereIn('student_name', ['Mika', 'Leo', 'Nina'])->get()->keyBy('student_name');
        $tutors = User::where('role', 'tutor')->get()->keyBy('email');

        if ($students->count() < 3) {
            return;
        }

        // [days from today, student, tutor email, subject, location, start, end, session status, payment status, method, tip, review]
        $plan = [
            [-50, 'Mika', 'adrique.aldana@hkat.test', 'Math', 'onsite', '09:00', '10:00', 'completed', 'paid', 'GCash', 0, [5, 'Mika finally enjoys fractions. Thank you!']],
            [-45, 'Leo', 'angelique.aldana@hkat.test', 'Science', 'onsite', '13:00', '14:30', 'completed', 'paid', 'BPI', 50, [4, 'Very patient and clear.']],
            [-40, 'Nina', 'michelle.pila@hkat.test', 'Reading', 'home', '10:00', '11:00', 'completed', 'paid', 'Cash', 0, null],
            [-35, 'Mika', 'glenn.pila@hkat.test', 'Drawing', 'onsite', '14:00', '16:00', 'completed', 'paid', 'GCash', 0, [5, 'She came home so proud of her drawing.']],
            [-28, 'Leo', 'adrique.aldana@hkat.test', 'English', 'online_1on1', '15:00', '16:00', 'completed', 'paid', 'GCash', 0, null],
            [-21, 'Nina', 'angelique.aldana@hkat.test', 'Filipino', 'onsite', '09:00', '10:00', 'completed', 'paid', 'BPI', 0, null],
            [-14, 'Mika', 'adrique.aldana@hkat.test', 'Math', 'onsite', '09:00', '10:00', 'completed', 'paid', 'GCash', 20, [5, 'Great review for her quiz.']],
            [-10, 'Leo', 'glenn.pila@hkat.test', 'Painting', 'onsite', '13:00', '15:00', 'completed', 'paid', 'Cash', 0, null],
            [-7, 'Nina', 'michelle.pila@hkat.test', 'Math', 'home', '10:00', '11:00', 'completed', 'paid', 'GCash', 0, null],
            [-5, 'Mika', 'tutor1@test.com', 'Math', 'onsite', '16:00', '17:00', 'cancelled', 'pending', null, 0, null],
            [-3, 'Leo', 'angelique.aldana@hkat.test', 'Math', 'onsite', '09:00', '10:30', 'completed', 'paid', 'BPI', 0, null],
            [-2, 'Nina', 'adrique.aldana@hkat.test', 'Reading', 'onsite', '15:00', '16:00', 'pending', 'pending', null, 0, null],
            [1, 'Mika', 'adrique.aldana@hkat.test', 'Science', 'onsite', '09:00', '10:00', 'confirmed', 'paid', 'GCash', 0, null],
            [2, 'Leo', 'angelique.aldana@hkat.test', 'English', 'online_1on1', '15:00', '16:00', 'pending', 'pending', null, 0, null],
            [4, 'Nina', 'michelle.pila@hkat.test', 'Writing', 'home', '10:00', '11:00', 'confirmed', 'paid', 'Cash', 0, null],
            [6, 'Mika', 'glenn.pila@hkat.test', 'Drawing', 'onsite', '14:00', '16:00', 'pending', 'pending', null, 0, null],
            [9, 'Leo', 'adrique.aldana@hkat.test', 'Math', 'online', '13:00', '14:00', 'confirmed', 'paid', 'BPI', 0, null],
        ];

        $today = now('Asia/Manila')->startOfDay();
        $made = [];

        foreach ($plan as $i => [$days, $studentName, $email, $subject, $location, $start, $end, $status, $paymentStatus, $method, $tip, $review]) {
            $student = $students[$studentName];
            $tutor = $tutors->get($email);

            if (! $tutor) {
                continue;
            }

            $date = $today->copy()->addDays($days);
            $price = RateCalculator::total($student->grade_level, $subject, $location, RateCalculator::hours($start, $end), $tutor->id);

            $session = TutoringSession::create([
                'student_profile_id' => $student->id,
                'tutor_id' => $tutor->id,
                'subject' => $subject,
                'session_type' => '1on1',
                'location_type' => $location,
                'session_date' => $date->toDateString(),
                'start_time' => $start,
                'end_time' => $end,
                'rate_applied' => $price,
                'status' => 'pending',
            ]);

            $payment = Payment::create(['session_id' => $session->id, 'amount' => $price, 'status' => 'pending']);

            if ($paymentStatus === 'paid') {
                DB::table('payments')->where('id', $payment->id)->update([
                    'status' => 'paid',
                    'paid_at' => $date->copy()->subDay()->setTime(18, 0),
                    'tip_amount' => $tip,
                    'method_label' => $method,
                    'transaction_reference' => strtoupper(substr($method, 0, 3)).'-DEMO-'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT),
                    'updated_at' => now(),
                ]);
            }

            if ($status !== 'pending') {
                $extra = $status === 'completed'
                    ? ['started_at' => $date->copy()->setTimeFromTimeString($start), 'ended_at' => $date->copy()->setTimeFromTimeString($end)]
                    : [];
                $session->refresh()->update(['status' => $status] + $extra);
            }

            if ($review) {
                DB::table('reviews')->insert([
                    'session_id' => $session->id,
                    'parent_id' => $student->parent_id,
                    'tutor_id' => $tutor->id,
                    'rating' => $review[0],
                    'comment' => $review[1],
                    'created_at' => $date->copy()->setTime(20, 0),
                    'updated_at' => $date->copy()->setTime(20, 0),
                ]);
            }

            $made[] = [$session, $tutor, $price, $tip, $status, $paymentStatus];
        }

        // One payroll payout already made, so the Payroll page shows history.
        foreach ($made as [$session, $tutor, $price, $tip, $status, $paymentStatus]) {
            if ($tutor->email === 'glenn.pila@hkat.test' && $status === 'completed' && $paymentStatus === 'paid') {
                DB::table('payouts')->insert([
                    'session_id' => $session->id,
                    'tutor_id' => $tutor->id,
                    'tutor_amount' => PayrollCalculator::tutorShare((float) $price, $tutor) + $tip,
                    'reference' => 'GC-DEMO-PAYOUT',
                    'paid_at' => now()->subDays(8),
                    'created_at' => now()->subDays(8),
                    'updated_at' => now()->subDays(8),
                ]);
            }
        }

        // Each note belongs to the session it is about (progress_notes.session_id).
        $notes = [
            ['Mika', 'adrique.aldana@hkat.test', 'Math', 'Can add and subtract fractions with the same denominator. Next: unlike denominators.'],
            ['Leo', 'angelique.aldana@hkat.test', 'Science', 'Understands the water cycle well. Needs more practice with science vocabulary.'],
        ];

        foreach ($notes as [$studentName, $email, $subject, $note]) {
            $tutor = $tutors->get($email);
            if (! $tutor) {
                continue;
            }

            $sessionId = DB::table('tutoring_sessions')
                ->where('student_profile_id', $students[$studentName]->id)
                ->where('tutor_id', $tutor->id)
                ->where('subject', $subject)
                ->where('status', 'completed')
                ->orderByDesc('session_date')
                ->value('id');

            DB::table('progress_notes')->insert([
                'student_profile_id' => $students[$studentName]->id,
                'tutor_id' => $tutor->id,
                'session_id' => $sessionId,
                'note' => $note,
                'created_at' => now()->subDays(3),
                'updated_at' => now()->subDays(3),
            ]);
        }
    }
}
