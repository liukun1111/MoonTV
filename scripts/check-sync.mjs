// 仅在隔离的本地测试库运行。会新建两个随机用户。
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = new URL(process.argv[2] || 'http://127.0.0.1:3100');
assert.equal(base.hostname, '127.0.0.1');
const credentials = () => ({
  username: 'test_' + randomUUID().slice(0, 12),
  password: randomUUID(),
});
const user = credentials();
const other = credentials();
async function request(path, cookie = '', data, expected = 200) {
  const response = await fetch(new URL('/api/' + path, base), {
    method: data ? 'POST' : 'GET',
    redirect: 'manual',
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify(data),
  });
  assert.equal(response.status, expected, path + ' HTTP ' + response.status);
  return response;
}
async function signIn(path, data) {
  const res = await request(path, '', data);
  const cookies = res.headers.getSetCookie();
  assert.ok(
    cookies.some((c) => c.startsWith('session=') && /HttpOnly/i.test(c))
  );
  return cookies.map((c) => c.split(';')[0]).join('; ');
}
assert.equal(
  (await (await request('server-config')).json()).AllowRegister,
  true
);
await request('register', '', { ...user, password: 'short' }, 400);
const first = await signIn('register', user);
await request('register', '', user, 409);
await request('login', '', { ...user, password: other.password }, 401);
const second = await signIn('login', user);
// 同名请求并发到达时只有一次写入可以成功。
const attempts = await Promise.all(
  [other.password, randomUUID()].map((password) =>
    fetch(new URL('/api/register', base), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...other, password }),
    })
  )
);
assert.deepEqual(attempts.map((res) => res.status).sort(), [200, 409]);
const outsider = attempts
  .find((res) => res.ok)
  .headers.getSetCookie()
  .map((c) => c.split(';')[0])
  .join('; ');

await request('favorites', '', undefined, 401);
await request(
  'favorites',
  first
    .split('; ')
    .filter((c) => c.startsWith('auth='))
    .join(''),
  undefined,
  401
);
const key = 'demo+12';
const favorite = {
  title: '测试片',
  source_name: '测试源',
  cover: '',
  year: '2026',
  total_episodes: 3,
  save_time: Date.now(),
  search_title: '测试片原名',
};
const record = { ...favorite, index: 1, play_time: 70, total_time: 900 };
const config = { enable: true, intro_time: 10, outro_time: 15 };
for (const [path, body] of Object.entries({
  favorites: { key, favorite },
  playrecords: { key, record },
  skipconfigs: { key, config },
  searchhistory: { keyword: favorite.title },
})) {
  await request(path, first, body);
  const read = async (cookie) => (await request(path, cookie)).json();
  const actual = await read(second);
  if (path === 'searchhistory') assert.deepEqual(actual, [favorite.title]);
  else
    assert.deepEqual(actual[key], body.favorite || body.record || body.config);
  assert.deepEqual(await read(outsider), path === 'searchhistory' ? [] : {});
}
if (process.env.NEXT_PUBLIC_DISABLE_YELLOW_FILTER === 'true') {
  const read = async (path, cookie = second) =>
    (await request(path, cookie)).json();
  const remove = async (path) => {
    const res = await fetch(new URL('/api/' + path, base), {
      method: 'DELETE',
      headers: { cookie: first },
    });
    assert.equal(res.status, 200, path);
  };
  for (const [path, body] of Object.entries({
    favorites: { key, favorite: { ...favorite, title: '分区样片' } },
    playrecords: { key, record: { ...record, title: '分区样片' } },
    skipconfigs: { key, config: { ...config, intro_time: 20 } },
  })) {
    const scoped = path + '?scope=adult';
    const original = await read(path);
    const separate = body.favorite || body.record || body.config;
    assert.deepEqual(await read(scoped), {});
    await request(scoped, first, body);
    assert.deepEqual(await read(scoped), { [key]: separate });
    assert.deepEqual(await read(scoped, outsider), {});
    assert.deepEqual(await read(path), original);
    if (path !== 'skipconfigs') {
      await remove(path);
      assert.deepEqual(await read(path), {});
      assert.deepEqual(await read(scoped), { [key]: separate });
      await request(path, first, {
        key,
        [path === 'favorites' ? 'favorite' : 'record']: original[key],
      });
    }
    await remove(
      path === 'skipconfigs'
        ? scoped + '&key=' + encodeURIComponent(key)
        : scoped
    );
    assert.deepEqual(await read(scoped), {});
    assert.deepEqual(await read(path), original);
  }
  console.log(
    'PASS separate libraries, same source and id, selective clearing and account isolation'
  );
}
const logout = await request('logout', second, {});
assert.ok(logout.headers.getSetCookie().some((c) => c.startsWith('session=;')));
console.log(
  'PASS registration, login, duplicate, invalid password, signed session, 4 synced collections, account isolation, logout'
);
const newPassword = randomUUID();
await request('change-password', first, { newPassword });
await request('favorites', first, undefined, 401);
await request('login', '', user, 401);
const renewed = await signIn('login', { ...user, password: newPassword });
assert.equal(
  (await (await request('favorites', renewed)).json())[key].title,
  favorite.title
);
console.log(
  'PASS password rotation, session invalidation and persistent library'
);
