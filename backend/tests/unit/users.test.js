const test = require('node:test');
const assert = require('node:assert');
const { toUser, isValidStatus, countUsers } = require('../../src/utils/users');

test('toUser never returns the password hash', () => {
  const user = toUser({ id: 1, full_name: 'Ram', email: 'ram@example.com', password_hash: 'x' });
  assert.strictEqual(user.name, 'Ram');
  assert.ok(!('password_hash' in user));
});

test('isValidStatus accepts only booleans', () => {
  assert.strictEqual(isValidStatus(false), true);
  assert.strictEqual(isValidStatus('false'), false);
});

test('countUsers counts active and inactive', () => {
  const counts = countUsers([{ isActive: true }, { isActive: false }]);
  assert.deepStrictEqual(counts, { total: 2, active: 1, inactive: 1 });
});
