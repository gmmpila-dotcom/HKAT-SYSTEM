<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Messages can carry one photo, and the sender can unsend a message.
 * An unsent message keeps its row (so the chat history stays in order)
 * but its text and photo are removed.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->string('photo_path')->nullable()->after('body');
            $table->timestamp('unsent_at')->nullable()->after('read_at');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn(['photo_path', 'unsent_at']);
        });
    }
};
