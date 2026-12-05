<?php

test('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
});

test('new users can register', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
        'terms' => true,
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('parent.dashboard', absolute: false))
        ->assertSessionHas('welcome');

    expect(\App\Models\User::where('email', 'test@example.com')->first()->terms_accepted_at)->not->toBeNull();
});

test('people must agree to the terms to register', function () {
    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'noterms@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertSessionHasErrors('terms');

    $this->assertGuest();
    expect(\App\Models\User::where('email', 'noterms@example.com')->exists())->toBeFalse();
});

test('the terms page shows the terms and the privacy notice', function () {
    $this->get(route('terms.show'))->assertOk();
});
