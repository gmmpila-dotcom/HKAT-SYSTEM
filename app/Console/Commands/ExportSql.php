<?php

namespace App\Console\Commands;

use App\Support\SqlExport;
use Illuminate\Console\Command;

class ExportSql extends Command
{
    protected $signature = 'hkat:export-sql {path=database/hkat_export.sql : Where to save the .sql file}';

    protected $description = 'Export the whole database (tables, rows, indexes, triggers) as a .sql file';

    public function handle(): int
    {
        $path = base_path($this->argument('path'));
        $out = @fopen($path, 'w');

        if ($out === false) {
            $this->error("Couldn't write to {$path}.");

            return self::FAILURE;
        }

        try {
            SqlExport::write($out);
        } catch (\Throwable $e) {
            fclose($out);
            $this->error('The export failed: '.$e->getMessage());

            return self::FAILURE;
        }

        fclose($out);
        $this->info('Saved the database export to '.$this->argument('path'));

        return self::SUCCESS;
    }
}
