<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tightens the database structure:
 *
 * 1. payouts gets real foreign keys to tutoring_sessions and users. A payout is
 *    payroll history, so it RESTRICTS deletes: a session or tutor that has been
 *    paid out can't be removed by accident.
 * 2. Indexes on the columns the app filters and joins on most. SQLite does not
 *    index foreign key columns by itself.
 */
return new class extends Migration
{
    private const INDEXES = [
        'tutoring_sessions' => [['tutor_id', 'session_date'], ['student_profile_id', 'session_date'], ['status'], ['session_date']],
        'payments' => [['session_id'], ['status']],
        'student_profiles' => [['parent_id']],
        'tutor_profiles' => [['user_id']],
        'progress_notes' => [['student_profile_id']],
        'messages' => [['conversation_id']],
        'reviews' => [['tutor_id']],
    ];

    public function up(): void
    {
        // SQLite can't add a foreign key to an existing table, so the table is rebuilt.
        Schema::create('payouts_new', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->unique()->constrained('tutoring_sessions')->restrictOnDelete();
            $table->foreignId('tutor_id')->index()->constrained('users')->restrictOnDelete();
            $table->decimal('tutor_amount', 10, 2);
            $table->string('reference')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        // Copy every payout whose session and tutor still exist.
        DB::statement('insert into payouts_new (id, session_id, tutor_id, tutor_amount, reference, paid_at, created_at, updated_at)
            select p.id, p.session_id, p.tutor_id, p.tutor_amount, p.reference, p.paid_at, p.created_at, p.updated_at
            from payouts p
            where exists (select 1 from tutoring_sessions s where s.id = p.session_id)
              and exists (select 1 from users u where u.id = p.tutor_id)');

        Schema::drop('payouts');
        Schema::rename('payouts_new', 'payouts');

        foreach (self::INDEXES as $tableName => $indexes) {
            Schema::table($tableName, function (Blueprint $table) use ($indexes) {
                foreach ($indexes as $columns) {
                    $table->index($columns);
                }
            });
        }
    }

    public function down(): void
    {
        foreach (self::INDEXES as $tableName => $indexes) {
            Schema::table($tableName, function (Blueprint $table) use ($indexes) {
                foreach ($indexes as $columns) {
                    $table->dropIndex($columns);
                }
            });
        }

        Schema::create('payouts_old', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('session_id')->unique();
            $table->unsignedBigInteger('tutor_id');
            $table->decimal('tutor_amount', 10, 2);
            $table->string('reference')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
        DB::statement('insert into payouts_old select id, session_id, tutor_id, tutor_amount, reference, paid_at, created_at, updated_at from payouts');
        Schema::drop('payouts');
        Schema::rename('payouts_old', 'payouts');
    }
};
