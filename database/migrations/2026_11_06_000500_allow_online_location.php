<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tutoring_sessions', function (Blueprint $table) {
            $table->string('location_type', 20)->default('onsite')->change();
        });
    }

    /**
     * Intentionally left empty: the old column only allowed "onsite" and "home",
     * so changing it back would break every online session already saved.
     * Only the rollback step changed here; the table itself is untouched.
     */
    public function down(): void
    {
        //
    }
};