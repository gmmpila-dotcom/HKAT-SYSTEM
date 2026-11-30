{{-- Used when Laravel renders a 404 page itself. --}}
@include('errors.friendly', \App\Support\FriendlyErrors::content(404, false))
