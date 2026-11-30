<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The applications table (tutor job applications) was created early on but no
 * page or code ever used it, so it is removed to keep the schema accurate.
 * Rolling back recreates it exactly as it was.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('applications');
    }

    public function down(): void
    {
        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('email');
            $table->string('phone')->nullable();
            $table->json('specializations')->nullable();
            $table->string('years_experience')->nullable();
            $table->text('cover_letter')->nullable();
            $table->string('resume_path')->nullable();
            $table->json('portfolio_paths')->nullable();
            $table->enum('status', ['new', 'under_review', 'interview', 'approved', 'rejected'])->default('new');
            $table->timestamps();
        });
    }
};
