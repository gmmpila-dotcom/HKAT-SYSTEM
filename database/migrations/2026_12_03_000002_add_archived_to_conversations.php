<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * "Archive chat": each side can hide a conversation from their own list.
 * Nothing is deleted, and a new message brings it back for both.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->timestamp('parent_archived_at')->nullable()->after('session_id');
            $table->timestamp('tutor_archived_at')->nullable()->after('parent_archived_at');
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropColumn(['parent_archived_at', 'tutor_archived_at']);
        });
    }
};
