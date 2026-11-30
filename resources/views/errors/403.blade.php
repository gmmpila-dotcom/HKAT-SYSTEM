{{-- Used when Laravel renders a 403 page itself. --}}
@include('errors.friendly', \App\Support\FriendlyErrors::content(403, false))
