<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

test('a tutor can save more than eight slots in one day', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    App\Models\TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true]);
    $slots = ['07:00', '08:00', '09:00', '10:00', '11:00', '13:00', '15:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

    $this->actingAs($tutor)
        ->patch(route('tutor.availability.update'), ['availability' => ['sun' => $slots]])
        ->assertSessionHasNoErrors();

    $saved = json_decode(DB::table('tutor_profiles')->where('user_id', $tutor->id)->value('availability'), true);
    expect(count($saved['sun']))->toBe(12);
});