<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Writes the whole SQLite database as a .sql script: every table, its rows,
 * the indexes and the triggers. Running the script in an empty SQLite database
 * (for example DB Browser > File > Import > Database from SQL file) recreates it.
 *
 * Used by the admin "Download backup" button and by `php artisan hkat:export-sql`.
 */
class SqlExport
{
    /** Framework tables whose rows are temporary or private (logins, cache, jobs, reset tokens). */
    private const SKIP_ROWS = ['sessions', 'cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs', 'password_reset_tokens'];

    /** @param resource $out */
    public static function write($out): void
    {
        $connection = DB::connection();

        if ($connection->getDriverName() !== 'sqlite') {
            throw new RuntimeException('The SQL export works with the SQLite database only.');
        }

        $pdo = $connection->getPdo();

        $objects = collect($connection->select(
            "SELECT type, name, tbl_name, sql FROM sqlite_master
             WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'
             ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'view' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, name"
        ));

        fwrite($out, "-- HKAT System database export\n");
        fwrite($out, '-- Created '.now('Asia/Manila')->format('Y-m-d H:i').' (Asia/Manila)'."\n");
        fwrite($out, "-- Import into an empty SQLite database to recreate it.\n\n");
        fwrite($out, "PRAGMA foreign_keys=OFF;\nBEGIN TRANSACTION;\n\n");

        foreach ($objects->where('type', 'table') as $table) {
            fwrite($out, "-- Table: {$table->name}\n{$table->sql};\n");

            if (! in_array($table->name, self::SKIP_ROWS, true)) {
                $quotedName = '"'.str_replace('"', '""', $table->name).'"';

                foreach ($connection->table($table->name)->cursor() as $row) {
                    $row = (array) $row;
                    $columns = implode(', ', array_map(fn ($c) => '"'.str_replace('"', '""', $c).'"', array_keys($row)));
                    $values = implode(', ', array_map(fn ($v) => match (true) {
                        $v === null => 'NULL',
                        is_int($v), is_float($v) => (string) $v,
                        default => $pdo->quote((string) $v),
                    }, array_values($row)));

                    fwrite($out, "INSERT INTO {$quotedName} ({$columns}) VALUES ({$values});\n");
                }
            }

            fwrite($out, "\n");
        }

        foreach ($objects->whereIn('type', ['view', 'index', 'trigger']) as $object) {
            fwrite($out, "-- ".ucfirst($object->type).": {$object->name}\n{$object->sql};\n\n");
        }

        fwrite($out, "COMMIT;\nPRAGMA foreign_keys=ON;\n");
    }

    public static function toString(): string
    {
        $out = fopen('php://temp', 'w+');
        self::write($out);
        rewind($out);
        $sql = stream_get_contents($out);
        fclose($out);

        return $sql;
    }
}
