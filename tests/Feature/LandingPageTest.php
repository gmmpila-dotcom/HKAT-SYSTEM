<?php

use App\Models\TutorProfile;
use App\Models\User;

test('the landing page shows real tutor numbers, not made-up ones', function () {
    $verified = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $verified->id, 'is_verified' => true]);
    $unverified = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $unverified->id, 'is_verified' => false]);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Landing')
            ->where('stats.tutors', 1)
            ->where('stats.rating', null)
            ->where('stats.reviews', 0));
});

test('a flashed status reaches every page as flash.status for the toast', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)
        ->withSession(['status' => 'child-added'])
        ->get(route('notifications.index'))
        ->assertInertia(fn ($page) => $page->where('flash.status', 'child-added'));
});
