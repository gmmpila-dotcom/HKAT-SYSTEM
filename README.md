# HKAT System

A booking, payment and tutor management system for **Happy Kid Arts and Tutorials**.
Parents book and pay for their children's tutoring and arts sessions, tutors run their classes
(on-site or online), and the admin confirms sessions, assigns tutors, records payments, pays
tutors and reads reports.

## Team

| Member | Demo role |
|---|---|
| Glenn | Admin |
| Mari | Parent |
| Precious | Tutor |

## Features

**Parents**
- Book tutoring or art sessions: pick a child, subject, length, place (on-site, home, online) and a free tutor; prices follow the rate card
- Pay (GCash, BPI or cash), add a tip, download receipts, and cancel a booking while it is still unpaid
- Follow each child's progress: tutor notes per subject, milestones and a private photo gallery
- Manage children (grade, birthdate, notes for tutors), message tutors, and review finished sessions

**Tutors**
- Dashboard of today's and upcoming sessions; start and end sessions, or run them online (Jitsi Meet)
- Write a wrap-up note and upload photos after each session
- My Students: every student with their history, notes and photos
- Profile: bio, subjects, weekly availability, certifications and experience, portfolio

**Admin**
- Dashboard with revenue, students, tutors and this week's sessions
- Confirm, complete or cancel sessions; smart auto-assign ranks free tutors by subject, availability, workload and history with the child
- Payments (mark paid, record cash, refunds), rate cards, payroll for tutors, weekly schedule
- Reports with charts, CSV exports and a full `.sql` database backup

**Everyone**
- Notifications that open the exact session or payment, messaging with photos and read receipts,
  confirmations before risky actions, and a layout that works on phones

## Built with

- **Database:** SQLite (one file: `database/database.sqlite`), schema in Laravel migrations
- **Back end:** Laravel 13 (PHP 8.4), Eloquent ORM
- **Front end:** React 18, Inertia.js 2, Tailwind CSS, Vite
- **Payments:** mock payments (GCash, BPI or cash). No real money moves.
- **Online classes:** Jitsi Meet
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

## Project structure

| Folder | What is in it |
|---|---|
| `app/Http/Controllers/` | Request handling, split into `Admin/`, `Parent/` and `Tutor/` |
| `app/Models/` | Eloquent models: User, StudentProfile, TutorProfile, TutoringSession, Payment, Review, ProgressNote, SessionPhoto, Conversation, Message, TutorCredential |
| `database/migrations/` | Every table, key, index and trigger |
| `database/seeders/` | Sample accounts and data |
| `resources/js/Pages/` | One React page per screen, split by role |
| `resources/js/Components/` | Shared pieces (buttons, pop-ups, pickers, notification bell) |
| `routes/web.php` | All page and action URLs |
| `tests/Feature/` | Automated tests for each workflow |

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
- **PayMongo is switched off.** Leave `PAYMONGO_SECRET_KEY` empty (the default). See *How payments work* below.

## How payments work

HKAT uses **mock payments**, so no real money moves:

1. The parent saves a payment method on **Billing**: GCash (mobile number), BPI (account number) or cash.
2. The parent clicks **Pay**. The app marks the payment as paid, and the admin can then confirm the session.
   For cash, the parent sends a cash request and the admin records the cash payment.

The project also contains code for real online payments through **PayMongo** (a checkout page and a
webhook that PayMongo calls when a payment succeeds). It is **switched off** and only turns on when
`PAYMONGO_SECRET_KEY` is set in `.env`. Turning it on would need a PayMongo account, and a public
HTTPS address for the webhook, because PayMongo can't reach a laptop running `php artisan serve`.

## Tests

```bash
php artisan test
```

## Making the submission ZIP

```bash
git archive --format=zip -o GroupName_ProjectTitle.zip HEAD
```

This packs the committed project files only, so `.env`, `vendor/`, `node_modules/` and the
database file stay out.
