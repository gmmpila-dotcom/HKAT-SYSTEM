<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\SqlExport;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Admin downloads: a full database backup (.sql) and spreadsheets (.csv) of sessions and payments. */
class DataExportController extends Controller
{
    public function backup(Request $request): StreamedResponse
    {
        $this->adminOnly($request);

        $name = 'hkat-backup-'.now('Asia/Manila')->format('Y-m-d-His').'.sql';

        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            SqlExport::write($out);
            fclose($out);
        }, $name, ['Content-Type' => 'application/sql; charset=UTF-8']);
    }

    public function sessions(Request $request): StreamedResponse
    {
        $this->adminOnly($request);

        $rows = DB::table('tutoring_sessions as s')
            ->leftJoin('student_profiles as st', 'st.id', '=', 's.student_profile_id')
            ->leftJoin('users as p', 'p.id', '=', 'st.parent_id')
            ->leftJoin('users as t', 't.id', '=', 's.tutor_id')
            ->orderBy('s.session_date')->orderBy('s.start_time')
            ->select([
                's.id', DB::raw('date(s.session_date) as session_date'), 's.start_time', 's.end_time', 'st.student_name', 'p.name as parent',
                't.name as tutor', 's.subject', 's.session_type', 's.location_type', 's.rate_applied', 's.status',
            ]);

        return $this->csv('hkat-sessions', ['Session ID', 'Date', 'Start', 'End', 'Student', 'Parent', 'Tutor', 'Subject', 'Type', 'Location', 'Price (PHP)', 'Status'], $rows);
    }

    public function payments(Request $request): StreamedResponse
    {
        $this->adminOnly($request);

        $rows = DB::table('payments as pay')
            ->leftJoin('tutoring_sessions as s', 's.id', '=', 'pay.session_id')
            ->leftJoin('student_profiles as st', 'st.id', '=', 's.student_profile_id')
            ->leftJoin('users as p', 'p.id', '=', 'st.parent_id')
            ->orderBy('pay.id')
            ->select([
                'pay.id', 'pay.session_id', DB::raw('date(s.session_date) as session_date'), 'st.student_name', 'p.name as parent', 'pay.amount',
                'pay.tip_amount', 'pay.status', 'pay.method_label', 'pay.paid_at',
            ]);

        return $this->csv('hkat-payments', ['Payment ID', 'Session ID', 'Session date', 'Student', 'Parent', 'Amount (PHP)', 'Tip (PHP)', 'Status', 'Method', 'Paid at'], $rows);
    }

    private function csv(string $name, array $headers, $query): StreamedResponse
    {
        return response()->streamDownload(function () use ($headers, $query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // so Excel reads names with ñ and other letters correctly
            fputcsv($out, $headers);

            foreach ($query->cursor() as $row) {
                fputcsv($out, array_map(fn ($v) => self::safeCell($v), array_values((array) $row)));
            }

            fclose($out);
        }, $name.'-'.now('Asia/Manila')->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Stops a cell such as "=SUM(...)" typed into a name from running as a formula in Excel. */
    private static function safeCell(mixed $value): mixed
    {
        if (is_string($value) && $value !== '' && in_array($value[0], ['=', '+', '-', '@'], true) && ! is_numeric($value)) {
            return "'".$value;
        }

        return $value;
    }

    private function adminOnly(Request $request): void
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }
    }
}
