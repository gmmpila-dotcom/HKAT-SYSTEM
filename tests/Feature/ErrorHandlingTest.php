<?php

use App\Models\StudentProfile;
use App\Models\User;
use App\Support\DatabaseErrors;
use App\Support\SafeWrite;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;

function databaseDown(): QueryException
{
    return new QueryException('sqlite', 'select * from users', [], new PDOException('SQLSTATE[HY000] [14] unable to open database file'));
}

function uniqueFailure(): QueryException
{
    return new QueryException('sqlite', 'insert into users', [], new PDOException('SQLSTATE[23000]: Integrity constraint violation: 19 UNIQUE constraint failed: users.email'));
}

beforeEach(function () {
    Route::middleware('web')->group(function () {
        Route::get('/_test/db-down', fn () => throw databaseDown());
        Route::post('/_test/db-down', fn () => throw databaseDown());
        Route::get('/_test/crash', fn () => throw new RuntimeException('boom'));
    });
});

test('a page shows the friendly database page when the database cannot be reached', function () {
    config(['app.debug' => false]);

    $this->get('/_test/db-down')
        ->assertStatus(503)
        ->assertSee('We can’t reach the database right now', false)
        ->assertSee('Try again')
        ->assertDontSee('Technical details')
        ->assertDontSee('select * from users');
});

test('technical details appear on the friendly page only while debugging', function () {
    config(['app.debug' => true]);

    $this->get('/_test/db-down')
        ->assertStatus(503)
        ->assertSee('We can’t reach the database right now', false)
        ->assertSee('Technical details')
        ->assertSee('unable to open database file');
});

test('an Inertia visit reloads the page in full so the friendly page shows', function () {
    $this->withHeaders(['X-Inertia' => 'true', 'X-Requested-With' => 'XMLHttpRequest'])
        ->get('/_test/db-down')
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location');
});

test('a failed save goes back to the form with a message instead of an error page', function () {
    $this->from('/parent/children')
        ->post('/_test/db-down', ['student_name' => 'Leo'])
        ->assertRedirect('/parent/children')
        ->assertSessionHasErrors(['database' => 'We can’t reach the database right now, so nothing was saved. Please try again in a minute.'])
        ->assertSessionHasInput('student_name', 'Leo');
});

test('unexpected errors and missing pages show friendly pages', function () {
    config(['app.friendly_errors' => true]);

    $this->get('/_test/crash')->assertStatus(500)->assertSee('Something went wrong on our side', false);
    $this->get('/this-page-does-not-exist')->assertStatus(404)->assertSee('That page doesn’t exist', false);
});

test('validation errors still work as before', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)
        ->from('/parent/children')
        ->post(route('parent.children.store'), [])
        ->assertRedirect('/parent/children')
        ->assertSessionHasErrors('student_name')
        ->assertSessionDoesntHaveErrors('database');
});

test('safe writes undo everything and explain the problem', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    try {
        SafeWrite::run(function () use ($parent) {
            StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Half saved', 'grade_level' => '3']);
            throw uniqueFailure();
        }, 'Could not save.');
        $this->fail('Expected a validation error.');
    } catch (ValidationException $e) {
        expect($e->errors()['database'][0])->toBe('This record already exists, so it wasn’t saved again.');
    }

    expect(StudentProfile::where('student_name', 'Half saved')->exists())->toBeFalse();
});

test('database errors get plain messages', function () {
    expect(DatabaseErrors::isConnectionProblem(databaseDown()))->toBeTrue()
        ->and(DatabaseErrors::isConnectionProblem(uniqueFailure()))->toBeFalse()
        ->and(DatabaseErrors::friendlyWriteMessage(new QueryException('sqlite', 'delete', [], new PDOException('FOREIGN KEY constraint failed'))))
        ->toBe('This is linked to other records, so it can’t be changed or removed.');
});

test('a locked database gets its own plain message', function () {
    config(['app.debug' => false]);
    Route::middleware('web')->get('/_test/db-locked', fn () => throw new QueryException('sqlite', 'update sessions', [], new PDOException('SQLSTATE[HY000]: General error: 5 database is locked')));

    $this->get('/_test/db-locked')
        ->assertStatus(503)
        ->assertSee('The database is busy right now');

    expect(config('database.connections.sqlite.busy_timeout'))->toBe(5000);
});
