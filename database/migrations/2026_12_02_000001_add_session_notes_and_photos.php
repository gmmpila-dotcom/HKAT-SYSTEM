<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Progress notes and photos belong to the session they came from.
 *
 * 1. progress_notes.session_id: a note written after a session points to that
 *    session, so the parent's Progress page shows it under the right subject.
 *    Older notes have no session, so the column is nullable.
 * 2. session_photos: photos a tutor uploads for one session. The files live
 *    in private storage; only the child's parent, the tutor and the admin can
 *    open them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('progress_notes', function (Blueprint $table) {
            $table->foreignId('session_id')->nullable()->after('tutor_id')
                ->constrained('tutoring_sessions')->cascadeOnDelete();
            $table->index('session_id');
        });

        Schema::create('session_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained('tutoring_sessions')->cascadeOnDelete();
            $table->foreignId('tutor_id')->constrained('users')->cascadeOnDelete();
            $table->string('path');
            $table->string('caption', 120)->nullable();
            $table->timestamps();

            $table->index('session_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('session_photos');

        Schema::table('progress_notes', function (Blueprint $table) {
            $table->dropForeign(['session_id']);
            $table->dropIndex(['session_id']);
            $table->dropColumn('session_id');
        });
    }
};
