<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Stores who the studio owner is in the database, instead of checking the
 * tutor's name in code. The owner keeps 100% of their sessions and is not
 * listed in payroll.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_owner')->default(false)->after('role');
        });

        // Carry over the owner the code used to look for by name.
        DB::table('users')->whereRaw('lower(name) like ?', ['%michelle pila%'])->update(['is_owner' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_owner');
        });
    }
};
