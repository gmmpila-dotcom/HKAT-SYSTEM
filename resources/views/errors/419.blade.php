{{-- Used when Laravel renders a 419 page itself. --}}
@include('errors.friendly', \App\Support\FriendlyErrors::content(419, false))
