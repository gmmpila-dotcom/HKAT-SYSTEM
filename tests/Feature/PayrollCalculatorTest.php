<?php

use App\Models\User;
use App\Support\PayrollCalculator;

test('a normal tutor gets 40 percent and the admin 60', function () {
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Adrique Aldana']);

    expect(PayrollCalculator::tutorShare(450, $tutor))->toBe(180.0);
    expect(PayrollCalculator::adminShare(450, $tutor))->toBe(270.0);
    expect(PayrollCalculator::tutorShare(1200, $tutor))->toBe(480.0);
});

test('the owner gets 100 percent', function () {
    $owner = User::factory()->create(['role' => 'tutor', 'name' => 'Michelle Pila', 'is_owner' => true]);

    expect(PayrollCalculator::tutorShare(550, $owner))->toBe(550.0);
    expect(PayrollCalculator::adminShare(550, $owner))->toBe(0.0);
});

test('amounts round to the centavo', function () {
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Sandara Cristin']);

    expect(PayrollCalculator::tutorShare(333.33, $tutor))->toBe(133.33);
});

test('the owner is read from the database, not from the name', function () {
    $sameName = User::factory()->create(['role' => 'tutor', 'name' => 'Michelle Pila']);
    $owner = User::factory()->create(['role' => 'tutor', 'name' => 'Someone Else', 'is_owner' => true]);

    expect(PayrollCalculator::isOwner($sameName))->toBeFalse()
        ->and(PayrollCalculator::isOwner($owner))->toBeTrue();
});
