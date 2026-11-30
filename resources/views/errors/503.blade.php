{{-- Used when Laravel renders a 503 page itself. --}}
@include('errors.friendly', \App\Support\FriendlyErrors::content(503, false))
