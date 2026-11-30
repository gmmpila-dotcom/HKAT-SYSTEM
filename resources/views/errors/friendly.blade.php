{{-- HKAT's friendly error page. Plain HTML with no database calls and no built assets, so it works even when the database or the build is the problem. --}}
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{{ $title }} · HKAT</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; min-height: 100vh; display: flex; background: #FAF3DD; color: #141a19; font: 17px/1.55 Figtree, system-ui, sans-serif; }
        .rail { width: 72px; flex: none; background: #B3DFDF; }
        main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px 20px; }
        .card { width: 100%; max-width: 560px; background: #fff; border: 1.5px solid #141a19; border-radius: 28px; overflow: hidden; }
        .top { background: #EAF1D1; border-bottom: 1.5px solid #141a19; padding: 22px 28px; }
        .brand { font-size: 14px; font-weight: 600; color: #006B6B; margin: 0 0 6px; }
        h1 { font: 700 30px/1.15 "Playfair Display", Georgia, serif; margin: 0; }
        .body { padding: 22px 28px 28px; }
        p { margin: 0 0 18px; color: #3e4c4a; }
        .code { font-size: 14px; color: #5e6b69; }
        .actions { display: flex; flex-wrap: wrap; gap: 10px; }
        .btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 18px; border-radius: 14px; border: 1.5px solid #141a19; font: 600 15px Figtree, sans-serif; color: #141a19; text-decoration: none; background: #fff; cursor: pointer; }
        .btn.primary { background: #006B6B; border-color: #006B6B; color: #fff; }
        .btn:focus-visible { outline: 3px solid #2AA9A9; outline-offset: 2px; }
        details { margin-top: 20px; font-size: 13px; color: #5e6b69; }
        details code { display: block; margin-top: 6px; padding: 10px; background: #f3f5f4; border-radius: 10px; overflow-wrap: anywhere; }
        @media (max-width: 600px) { .rail { display: none; } }
    </style>
</head>
<body>
    <div class="rail" aria-hidden="true"></div>
    <main>
        <section class="card" role="alert">
            <div class="top">
                <p class="brand">Happy Kid Arts and Tutorials</p>
                <h1>{{ $title }}</h1>
            </div>
            <div class="body">
                <p>{{ $message }}</p>
                <div class="actions">
                    @if ($showRetry)
                        <a class="btn primary" href="{{ request()->fullUrl() }}">Try again</a>
                    @endif
                    <a class="btn {{ $showRetry ? '' : 'primary' }}" href="{{ url('/dashboard') }}">Go to dashboard</a>
                    <a class="btn" href="{{ url('/') }}">Home page</a>
                </div>
                <p class="code" style="margin:18px 0 0">Error {{ $status }}. The details were saved in the app’s log for the team.</p>
                @if (! empty($details))
                    <details>
                        <summary>Technical details (only shown while APP_DEBUG is on)</summary>
                        <code>{{ $details }}</code>
                    </details>
                @endif
            </div>
        </section>
    </main>
</body>
</html>
