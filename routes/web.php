<?php

use App\Http\Controllers\Admin\AutoAssignController;
use App\Http\Controllers\Admin\CashPaymentController;
use App\Http\Controllers\Admin\DataExportController;
use App\Http\Controllers\Admin\PayrollController;
use App\Http\Controllers\Admin\RefundController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\ScheduleController;
use App\Http\Controllers\Admin\SessionController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Admin\TutorAvailabilityController;
use App\Http\Controllers\Admin\TutorController;
use App\Http\Controllers\Admin\TutorDirectoryController;
use App\Http\Controllers\Admin\TutorRateController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OnlineSessionController;
use App\Http\Controllers\Parent\BillingController;
use App\Http\Controllers\Parent\BookingController;
use App\Http\Controllers\Parent\CancelBookingController;
use App\Http\Controllers\Parent\ChildController;
use App\Http\Controllers\Parent\DashboardController;
use App\Http\Controllers\Parent\PaymentController;
use App\Http\Controllers\Parent\PaymentFlowController;
use App\Http\Controllers\Parent\ProgressController;
use App\Http\Controllers\Parent\ReceiptController;
use App\Http\Controllers\Parent\ReviewController;
use App\Http\Controllers\PayMongoWebhookController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicTutorController;
use App\Http\Controllers\SessionPhotoController;
use App\Http\Controllers\SessionProgressController;
use App\Http\Controllers\Tutor\CredentialController;
use App\Http\Controllers\Tutor\MyProfileController;
use App\Http\Controllers\Tutor\SessionWrapUpController;
use App\Http\Controllers\Tutor\StudentDirectoryController;
use App\Http\Controllers\TutorProfileController;
use App\Models\Review;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Support\Home;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    // Real numbers for the hero, so the landing page never shows made-up stats.
    $rating = Review::avg('rating');

    return Inertia::render('Landing', [
        'stats' => [
            'tutors' => TutorProfile::where('is_verified', true)->count(),
            'rating' => $rating ? round((float) $rating, 1) : null,
            'reviews' => Review::count(),
            'lessons' => TutoringSession::where('status', 'completed')->count(),
        ],
    ]);
})->name('home');

// Old shared dashboard: send each user to their own dashboard, keeping any
// one-time message (like the welcome notice) for the next page.
Route::get('/dashboard', function (Request $request) {
    $request->session()->reflash();

    return redirect(Home::for($request->user()));
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/admin/dashboard', [App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('admin.dashboard');
    Route::get('/admin/schedule', [ScheduleController::class, 'index'])->name('admin.schedule.index');
    Route::get('/admin/students', [StudentController::class, 'index'])->name('admin.students.index');
    Route::get('/admin/payments', [App\Http\Controllers\Admin\PaymentController::class, 'index'])->name('admin.payments.index');
    Route::get('/admin/auto-assign/pending', [AutoAssignController::class, 'pending'])->name('admin.autoassign.pending');
    Route::get('/admin/sessions/{session}/suggestions', [AutoAssignController::class, 'suggest'])->name('admin.sessions.suggestions');
    Route::patch('/admin/sessions/{session}/assign', [AutoAssignController::class, 'assign'])->name('admin.sessions.assign');
    Route::patch('/admin/tutors/{tutorProfile}', [TutorDirectoryController::class, 'update'])->name('admin.tutors.update');
    Route::put('/admin/tutors/{tutorProfile}/availability', [TutorAvailabilityController::class, 'update'])->name('admin.tutors.availability.update');
    Route::put('/admin/tutor-rates/{user}', [TutorRateController::class, 'update'])->name('admin.tutor-rates.update');
    Route::delete('/admin/tutor-rates/{user}', [TutorRateController::class, 'destroy'])->name('admin.tutor-rates.destroy');
    Route::patch('/admin/payments/{payment}/mark-cash', [CashPaymentController::class, 'store'])->name('admin.payments.cash');
    Route::patch('/admin/payments/{payment}/refund', [RefundController::class, 'store'])->name('admin.payments.refund');
    Route::delete('/admin/tutors/{tutorProfile}', [TutorDirectoryController::class, 'destroy'])->name('admin.tutors.destroy');

    Route::get('/admin/tutors', [TutorDirectoryController::class, 'index'])->name('admin.tutors.index');
    Route::post('/admin/tutors', [TutorDirectoryController::class, 'store'])->name('admin.tutors.store');
    Route::patch('/admin/tutors/{tutorProfile}/toggle-verified', [TutorController::class, 'toggleVerified'])->name('admin.tutors.toggle-verified');

    Route::get('/admin/sessions', [SessionController::class, 'index'])->name('admin.sessions.index');
    Route::get('/admin/reports', [ReportController::class, 'index'])->name('admin.reports.index');
    Route::get('/admin/backup/database', [DataExportController::class, 'backup'])->name('admin.backup.database');
    Route::get('/admin/exports/sessions', [DataExportController::class, 'sessions'])->name('admin.exports.sessions');
    Route::get('/admin/exports/payments', [DataExportController::class, 'payments'])->name('admin.exports.payments');
    Route::patch('/admin/payments/{payment}/mark-paid', [SessionController::class, 'markAsPaid'])->name('admin.payments.mark-paid');
    Route::get('/admin/payroll', [PayrollController::class, 'index'])->name('admin.payroll.index');
    Route::post('/admin/payroll/{tutor}/pay', [PayrollController::class, 'pay'])->name('admin.payroll.pay');
    Route::patch('/admin/sessions/{session}/confirm', [SessionController::class, 'confirm'])->name('admin.sessions.confirm');
    Route::patch('/admin/sessions/{session}/complete', [SessionController::class, 'complete'])->name('admin.sessions.complete');
    Route::patch('/admin/sessions/{session}/cancel', [SessionController::class, 'cancel'])->name('admin.sessions.cancel');

    Route::get('/tutor/dashboard', [TutorProfileController::class, 'dashboard'])->name('tutor.dashboard');
    Route::get('/tutor/schedule', [App\Http\Controllers\Tutor\ScheduleController::class, 'index'])->name('tutor.schedule.index');
    Route::patch('/tutor/availability', [MyProfileController::class, 'updateAvailability'])->name('tutor.availability.update');
    Route::post('/tutor/portfolio', [MyProfileController::class, 'storePortfolio'])->name('tutor.portfolio.store');
    Route::post('/tutor/photo', [MyProfileController::class, 'updatePhoto'])->name('tutor.photo.update');
    Route::post('/tutor/credentials', [CredentialController::class, 'store'])->name('tutor.credentials.store');
    Route::patch('/tutor/credentials/{credential}', [CredentialController::class, 'update'])->name('tutor.credentials.update');
    Route::delete('/tutor/credentials/{credential}', [CredentialController::class, 'destroy'])->name('tutor.credentials.destroy');
    Route::delete('/tutor/portfolio/{index}', [MyProfileController::class, 'destroyPortfolio'])->whereNumber('index')->name('tutor.portfolio.destroy');

    Route::get('/tutor/students', [StudentDirectoryController::class, 'index'])->name('tutor.students.index');

    Route::get('/tutor/profile', [MyProfileController::class, 'show'])->name('tutor.profile.edit');
    Route::patch('/tutor/profile', [TutorProfileController::class, 'update'])->name('tutor.profile.update');

    Route::get('/parent/dashboard', [DashboardController::class, 'index'])->name('parent.dashboard');

    Route::get('/parent/book', [BookingController::class, 'create'])->name('parent.booking.create');
    Route::post('/parent/book', [BookingController::class, 'store'])->name('parent.booking.store');
    Route::get('/parent/book/rate', [BookingController::class, 'calculateRate'])->name('parent.booking.rate');
    Route::get('/parent/book/availability', [BookingController::class, 'availability'])->name('parent.booking.availability');
    Route::get('/parent/book/match', [BookingController::class, 'match'])->name('parent.booking.match');

    Route::get('/parent/progress', [ProgressController::class, 'index'])->name('parent.progress.index');
    Route::get('/parent/progress/gallery', [ProgressController::class, 'gallery'])->name('parent.progress.gallery');
    Route::get('/session-photos/{photo}', [SessionPhotoController::class, 'show'])->name('session-photos.show');
    Route::post('/tutor/sessions/{session}/wrap-up', [SessionWrapUpController::class, 'store'])->name('tutor.sessions.wrap-up');
    Route::delete('/tutor/session-photos/{photo}', [SessionWrapUpController::class, 'destroyPhoto'])->name('tutor.session-photos.destroy');

    Route::get('/parent/billing', [BillingController::class, 'index'])->name('parent.billing.index');
    Route::get('/parent/receipts/{payment}', [ReceiptController::class, 'show'])->name('parent.receipts.show');
    Route::get('/online/{session}', [OnlineSessionController::class, 'show'])->name('online.show');
    Route::post('/online/{session}/end', [OnlineSessionController::class, 'end'])->name('online.end');
    Route::post('/sessions/{session}/start', [SessionProgressController::class, 'start'])->name('sessions.start');
    Route::post('/sessions/{session}/finish', [SessionProgressController::class, 'finish'])->name('sessions.finish');
    Route::post('/parent/payments/{payment}/tip', [PaymentFlowController::class, 'tip'])->name('parent.payments.tip');
    Route::post('/parent/payments/{payment}/demo-pay', [PaymentFlowController::class, 'demoPay'])->name('parent.payments.demo');
    Route::patch('/parent/payment-method', [PaymentFlowController::class, 'method'])->name('parent.payment-method.update');
    Route::post('/parent/payments/{payment}/cash-request', [PaymentFlowController::class, 'cashRequest'])->name('parent.payments.cash-request');
    Route::post('/parent/payments/{payment}/checkout', [PaymentController::class, 'checkout'])->name('parent.payments.checkout');
    Route::get('/parent/payments/{payment}/success', [PaymentController::class, 'success'])->name('parent.payments.success');
    Route::get('/parent/payments/{payment}/cancel', [PaymentController::class, 'cancel'])->name('parent.payments.cancel');

    Route::get('/parent/children', [ChildController::class, 'index'])->name('parent.children.index');
    Route::post('/parent/children', [ChildController::class, 'store'])->name('parent.children.store');
    Route::patch('/parent/children/{studentProfile}', [ChildController::class, 'update'])->name('parent.children.update');
    Route::delete('/parent/children/{studentProfile}', [ChildController::class, 'destroy'])->name('parent.children.destroy');
    Route::post('/parent/sessions/{session}/review', [ReviewController::class, 'store'])->name('parent.sessions.review');
    Route::patch('/parent/sessions/{session}/cancel', CancelBookingController::class)->name('parent.sessions.cancel');

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/{notification}/open', [NotificationController::class, 'open'])->name('notifications.open');
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');
    Route::get('/messages', [MessageController::class, 'index'])->name('messages.index');
    Route::post('/messages', [MessageController::class, 'store'])->name('messages.store');
    Route::get('/messages/{conversation}', [MessageController::class, 'show'])->name('messages.show');
    Route::post('/messages/{conversation}', [MessageController::class, 'send'])->name('messages.send');
    Route::patch('/messages/{conversation}/archive', [MessageController::class, 'archive'])->name('messages.archive');
    Route::get('/messages/{conversation}/photos/{message}', [MessageController::class, 'photo'])->name('messages.photo');
    Route::patch('/messages/{conversation}/unsend/{message}', [MessageController::class, 'unsend'])->name('messages.unsend');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::get('/terms-of-service', function () {
    return Inertia::render('TermsOfService');
})->name('terms.show');

Route::get('/tutors', [PublicTutorController::class, 'index'])->name('tutors.index');

Route::get('/tutors/{tutorProfile}', [PublicTutorController::class, 'show'])->name('tutors.show');

require __DIR__.'/auth.php';

Route::post('/webhooks/paymongo', PayMongoWebhookController::class)->name('webhooks.paymongo');
