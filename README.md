# HKAT System

A booking, payment and tutor management system for **Happy Kid Arts and Tutorials**.
Parents book and pay for their children's tutoring and arts sessions, tutors run their classes
(on-site or online), and the admin confirms sessions, assigns tutors, records payments, pays
tutors and reads reports.

## Built with

- **Database:** SQLite (one file: `database/database.sqlite`), schema in Laravel migrations
- **Back end:** Laravel 13 (PHP 8.4), Eloquent ORM
- **Front end:** React 18, Inertia.js 2, Tailwind CSS, Vite
- **Payments and online classes:** PayMongo checkout, Jitsi Meet
- **Tests:** Pest

## Run it on your computer

You need PHP 8.4, Composer and Node.js.

```bash
composer install
npm install --legacy-peer-deps
cp .env.example .env          # on Windows PowerShell: copy .env.example .env
php artisan key:generate
php artisan migrate --seed    # creates database/database.sqlite and fills it with sample data
npm run build
php artisan serve
```

Then open http://127.0.0.1:8000.

## Recreate the database

The database is rebuilt from code, so no database file needs to be shared:

- `database/migrations/` creates every table, key and constraint.
- `database/seeders/` adds sample accounts, children, tutors, and sample sessions in every status
  (past and upcoming, paid and unpaid, with tips, reviews, progress notes and one payroll payout),
  dated relative to today so the dashboards and Reports always have data.
- Starting prices come from `config/rates.php` and are copied into the `rate_bands` and `flat_rates` tables.

To start over with a clean database: `php artisan migrate:fresh --seed`

To look at the data, open `database/database.sqlite` in **DB Browser for SQLite**.

## Backup and export

- **Admin → Reports → Download database backup (.sql):** the whole database (tables, rows, indexes and triggers) as one `.sql` file.
  To restore it, open DB Browser for SQLite → **File → Import → Database from SQL file**.
- **Admin → Reports → Export sessions / payments (CSV):** spreadsheets that open in Excel or Google Sheets.
- **From the terminal:** `php artisan hkat:export-sql` saves the same `.sql` file to `database/hkat_export.sql`.
  Commit that file before making the submission ZIP so the ZIP includes a database export.

## Database triggers

`payment_status_history` is filled by two SQLite triggers (`payments_status_created` and
`payments_status_changed`): every time a payment is created or its status changes, the database
itself records the old and new status. SQLite has triggers but no stored procedures.

## Sample accounts

All sample accounts use the password `testpass123`.

| Role | Email |
|---|---|
| Admin | admin@test.com |
| Parent | parent1@test.com, parent2@test.com |
| Tutor | tutor1@test.com, and the tutors in `RealTutorsSeeder` (for example michelle.pila@hkat.test) |

## Settings

All settings and keys go in `.env`, which is never uploaded to GitHub. `.env.example` lists them with empty values.

- `APP_FRIENDLY_ERRORS=true` shows HKAT's friendly error pages even while `APP_DEBUG=true`.
  Database errors always get the friendly page. Every error is still written to `storage/logs/laravel.log`.
- `PAYMONGO_SECRET_KEY` turns on online payments. Without it, the app uses cash and demo payments.

## Tests

```bash
php artisan test
```

## Making the submission ZIP

```bash
git archive --format=zip -o GroupName_ProjectTitle.zip HEAD
```

This packs the committed project files only, so `.env`, `vendor/`, `node_modules/` and the
database file stay out. Files marked `export-ignore` in `.gitattributes` (AI-assistant settings
and old notes) are left out too.
