<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payouts', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('session_id')->unique();
            $table->unsignedBigInteger('tutor_id');
            $table->decimal('tutor_amount', 10, 2);
            $table->string('reference')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        if (! Schema::hasColumn('tutor_profiles', 'gcash_number')) {
            Schema::table('tutor_profiles', function (Blueprint $table) {
                $table->string('gcash_number')->nullable();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('payouts');
    }
};