const assert = require('node:assert/strict');
const { test } = require('node:test');

const baseUrl = process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

async function get(path) {
  return fetch(new URL(path, baseUrl), { redirect: 'manual' });
}

test('home redirects to Browse', async () => {
  const response = await get('/');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/opportunities');
});

test('login and registration pages render', async () => {
  const login = await get('/login');
  assert.equal(login.status, 200);
  assert.match(await login.text(), /Welcome back/);

  const register = await get('/register');
  assert.equal(register.status, 200);
  assert.match(await register.text(), /Create your account/);
});

test('Browse page renders', async () => {
  const response = await get('/opportunities');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /VolunteerBoard/);
});

test('new and personal opportunities pages require login', async () => {
  for (const path of ['/opportunities/new', '/opportunities/mine']) {
    const response = await get(path);
    assert.equal(response.status, 302, `${path} should redirect`);
    assert.equal(response.headers.get('location'), '/login');
  }
});

test('login rejects an empty submission', async () => {
  const response = await fetch(new URL('/login', baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(),
    redirect: 'manual'
  });
  assert.equal(response.status, 400);
  assert.match(await response.text(), /Invalid username\/email or password/);
});
