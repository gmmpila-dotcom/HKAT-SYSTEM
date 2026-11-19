export function teacherName(name) {
    const first = String(name || '').trim().split(/\s+/)[0];
    return first ? 'Teacher ' + first : '';
}
