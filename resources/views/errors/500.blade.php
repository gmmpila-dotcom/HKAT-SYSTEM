{{-- Used when Laravel renders a 500 page itself. --}}
@include('errors.friendly', \App\Support\FriendlyErrors::content(500, false))
