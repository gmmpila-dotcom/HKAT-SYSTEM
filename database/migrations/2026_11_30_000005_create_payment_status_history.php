<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * A history of every payment status change, recorded by the DATABASE itself.
 *
 * Two SQLite triggers write to payment_status_history:
 * - when a payment is created (no old status -> its first status)
 * - when a payment's status changes, for example pending -> paid
 *
 * Because it's a trigger, the history is kept no matter which part of the app,
 * or which tool (DB Browser included), changes the payment.
 * Note: SQLite has triggers and views but no stored procedures.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->index()->constrained('payments')->cascadeOnDelete();
            $table->string('old_status')->nullable();
            $table->string('new_status');
            $table->timestamp('changed_at')->useCurrent();
        });

        DB::unprepared("
            CREATE TRIGGER payments_status_created
            AFTER INSERT ON payments
            BEGIN
                INSERT INTO payment_status_history (payment_id, old_status, new_status, changed_at)
                VALUES (NEW.id, NULL, NEW.status, CURRENT_TIMESTAMP);
            END;
        ");

        DB::unprepared("
            CREATE TRIGGER payments_status_changed
            AFTER UPDATE OF status ON payments
            WHEN OLD.status IS NOT NEW.status
            BEGIN
                INSERT INTO payment_status_history (payment_id, old_status, new_status, changed_at)
                VALUES (NEW.id, OLD.status, NEW.status, CURRENT_TIMESTAMP);
            END;
        ");

        // Start the history for payments that already exist.
        DB::statement('INSERT INTO payment_status_history (payment_id, old_status, new_status, changed_at)
            SELECT id, NULL, status, COALESCE(updated_at, created_at, CURRENT_TIMESTAMP) FROM payments');
    }

    public function down(): void
    {
        DB::unprepared('DROP TRIGGER IF EXISTS payments_status_changed');
        DB::unprepared('DROP TRIGGER IF EXISTS payments_status_created');
        Schema::dropIfExists('payment_status_history');
    }
};
