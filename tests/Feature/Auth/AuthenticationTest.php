<?php

use App\Models\User;

test('login screen can be rendered', function () {
    $response = $this->get('/login');

    $response->assertStatus(200);
});

test('users with parent role are redirected to parent dashboard', function () {
    $user = User::factory()->create(['role' => 'parent']);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('parent.dashboard', absolute: false));
});

test('users with tutor role are redirected to tutor dashboard', function () {
    $user = User::factory()->create(['role' => 'tutor']);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('tutor.dashboard', absolute: false));
});

test('users with admin role are redirected to admin dashboard', function () {
    $user = User::factory()->create(['role' => 'admin']);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('admin.dashboard', absolute: false));
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post('/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/logout');

    $this->assertGuest();
    $response->assertRedirect('/');
});

test('logging in shows a one-time welcome notice', function () {
    $user = \App\Models\User::factory()->create(['role' => 'parent', 'name' => 'Precious Cruz']);

    $this->post('/login', ['email' => $user->email, 'password' => 'password'])
        ->assertSessionHas('welcome', 'You’re logged in. Welcome back, Precious!');
});

test('the old dashboard address sends each user to their own dashboard', function (string $role, string $route) {
    $user = \App\Models\User::factory()->create(['role' => $role]);

    $this->actingAs($user)->get('/dashboard')->assertRedirect(route($route, absolute: false));
})->with([
    'parent' => ['parent', 'parent.dashboard'],
    'tutor' => ['tutor', 'tutor.dashboard'],
    'admin' => ['admin', 'admin.dashboard'],
]);
