<?php

use App\Support\RateCalculator;

test('online one on one follows the tutor grade rate', function () {
    expect(RateCalculator::hourly('Grade 2', 'Filipino', 'online_1on1'))->toBe(200.0);
    expect(RateCalculator::hourly('Grade 2', 'Math', 'online_1on1'))->toBe(250.0);
    expect(RateCalculator::total('Grade 5', 'Filipino', 'online_1on1', 2.0))->toBe(500.0);
});

test('online class is fifty pesos less', function () {
    expect(RateCalculator::hourly('Grade 2', 'Filipino', 'online'))->toBe(150.0);
    expect(RateCalculator::hourly('Grade 2', 'Math', 'online'))->toBe(200.0);
    expect(RateCalculator::hourly('Grade 8', 'Filipino', 'online'))->toBe(300.0);
});

test('online is for academic subjects only', function () {
    RateCalculator::total('Grade 2', 'Drawing', 'online_1on1', 1.0);
})->throws(InvalidArgumentException::class);