import { assert, assertEquals } from 'https://deno.land/std@0.168.0/testing/asserts.ts';
import { bucketsFor, deviceIdOf, networkOf, RATE_LIMITS, refundable, scopeOf } from './quota.ts';

const names = (subject: Parameters<typeof bucketsFor>[0]) =>
  bucketsFor(subject).map((bucket) => bucket.identifier);

Deno.test('a family behind one router: each person has their own day', () => {
  const people = [1, 2, 3, 4, 5].map((n) =>
    bucketsFor({
      userId: `person-${n}`,
      isGuest: true,
      deviceHash: `device-${n}`,
      networkHash: 'home',
    })
  );

  // The only budgets they share are the network's and the system's, and those must hold all of
  // them using their full allowance within the same hour, with room to spare.
  const count = new Map<string, number>();
  for (const buckets of people) {
    for (const { identifier } of buckets) count.set(identifier, (count.get(identifier) ?? 0) + 1);
  }
  const shared = [...count].filter(([, uses]) => uses > 1).map(([identifier]) => identifier);
  assertEquals(shared.sort(), [
    'guestNetworkDay:home',
    'guestNetworkHour:home',
    'guestSystemDay:all',
    'networkDay:home',
    'networkHour:home',
    'systemDay:all',
  ]);
  assert(RATE_LIMITS.guestNetworkHour.max >= people.length * RATE_LIMITS.guestDay.max * 4);
});

Deno.test('a guest who reinstalls is a new account on the same device budget', () => {
  const before = names({ userId: 'a', isGuest: true, deviceHash: 'phone', networkHash: null });
  const after = names({ userId: 'b', isGuest: true, deviceHash: 'phone', networkHash: null });

  assert(before.includes('guestDeviceDay:phone'));
  assert(after.includes('guestDeviceDay:phone'));
  assertEquals(RATE_LIMITS.guestDeviceDay.max, RATE_LIMITS.guestDay.max);
});

Deno.test('an account holder is not held to what guests did on the same device', () => {
  const buckets = names({ userId: 'a', isGuest: false, deviceHash: 'phone', networkHash: 'home' });
  assert(!buckets.some((identifier) => identifier.startsWith('guest')));
  assert(RATE_LIMITS.deviceDay.max >= RATE_LIMITS.accountDay.max * 2);
});

Deno.test('leaving the device out is no way around its limit, with an account or without', () => {
  for (const isGuest of [true, false]) {
    const subject = { userId: 'a', isGuest, networkHash: 'home' };
    assert(names({ ...subject, deviceHash: null }).includes('unknownDeviceNetworkHour:home'));
    assert(!names({ ...subject, deviceHash: 'phone' }).includes('unknownDeviceNetworkHour:home'));
  }
});

Deno.test('one address cannot use up what everyone shares', () => {
  assert(RATE_LIMITS.networkDay.max * 10 <= RATE_LIMITS.systemDay.max);
  assert(RATE_LIMITS.guestNetworkDay.max * 10 <= RATE_LIMITS.guestSystemDay.max);
  // And still holds five account holders at one address using everything they have.
  assert(RATE_LIMITS.networkDay.max >= 5 * RATE_LIMITS.accountDay.max * 4);
});

Deno.test('a refund returns what was the person’s own, and nothing shared', () => {
  const buckets = bucketsFor({ userId: 'a', isGuest: true, deviceHash: 'd', networkHash: 'n' });
  assertEquals(refundable(buckets).sort(), ['deviceDay:d', 'guestDay:a', 'guestDeviceDay:d']);
});

Deno.test('the operational query knows the same limits as the code', async () => {
  const sql = await Deno.readTextFile('docs/ops/telemetry-queries.sql');
  for (const [name, { max, windowSeconds }] of Object.entries(RATE_LIMITS)) {
    const window = windowSeconds === 3600 ? '1 hour' : '1 day';
    assert(sql.includes(`('${name}', ${max}, INTERVAL '${window}')`), name);
  }
});

Deno.test('guests run out of system budget before account holders do', () => {
  assert(RATE_LIMITS.guestSystemDay.max < RATE_LIMITS.systemDay.max);
});

Deno.test(
  'every limit has a scope, and an unknown identifier is never blamed on the person',
  () => {
    assertEquals(scopeOf('guestDay:u'), 'account');
    assertEquals(scopeOf('accountHour:u'), 'account');
    assertEquals(scopeOf('guestDeviceDay:d'), 'device');
    assertEquals(scopeOf('unknownDeviceNetworkHour:n'), 'network');
    assertEquals(scopeOf('systemDay:all'), 'system');
    assertEquals(scopeOf('constructor:x'), 'system');
    assertEquals(scopeOf(''), 'system');
  }
);

Deno.test('an IPv6 customer cannot leave their budget by changing address inside their /64', () => {
  assertEquals(networkOf('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2::/64');
  assertEquals(networkOf('2001:DB8:0001:2::9'), '2001:db8:1:2::/64');
  assertEquals(networkOf('2001:db8::1'), '2001:db8:0:0::/64');
  assert(networkOf('2001:db8:1:3::1') !== networkOf('2001:db8:1:2::1'));
});

Deno.test('an IPv4 address is used whole, however it is written', () => {
  assertEquals(networkOf('203.0.113.7'), '203.0.113.7');
  assertEquals(networkOf('::ffff:203.0.113.7'), '203.0.113.7');
});

Deno.test('only a SHA-256 is accepted as a device id', () => {
  const read = (value: string) => deviceIdOf(new Headers({ 'x-device-id': value }));
  assertEquals(read('a1'.repeat(32)), 'a1'.repeat(32));
  for (const value of ['', 'phone', 'A1'.repeat(32), 'a'.repeat(63), 'a'.repeat(65)]) {
    assertEquals(read(value), null, value);
  }
  assertEquals(deviceIdOf(new Headers()), null);
});
