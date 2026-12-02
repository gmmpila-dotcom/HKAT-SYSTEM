<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Refunds for paid sessions that were cancelled.
 * A refund is due when the session is cancelled and its payment is paid but refunded_at is empty.
 * The admin marks it refunded with a reference (for example the GCash or BPI transfer number).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->timestamp('refunded_at')->nullable();
            $table->string('refund_reference', 100)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['refunded_at', 'refund_reference']);
        });
    }
};
