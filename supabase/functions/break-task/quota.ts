/**
 * Who may ask for a plan how often.
 *
 * The rule the limits are built on: a person is limited by their account and their device, never
 * by their neighbours. A family shares one address behind its router, and a mobile operator can
 * put a great many strangers behind one, so an address says very little about who is asking. The
 * network budget is therefore only a loose ceiling against scripts, and the tight limits sit on
 * the account and the device.
 *
 * None of this is proof of identity. The device id is a claim made by the client, and a script can
 * invent a new one per request. What that buys it is bounded: invented devices still share the
 * network budget, all guests together share one of their own, and the whole system has a daily
 * ceiling. Proving that a request comes from a real install needs platform attestation.
 */

const HOUR = 3600;
const DAY = 24 * HOUR;

export const RATE_LIMITS = {
  /** A burst guard, the same for everyone with an account. */
  accountHour: { max: 20, windowSeconds: HOUR },
  accountDay: { max: 30, windowSeconds: DAY },
  /** Guests can start at once; an account is what raises the limit. */
  guestDay: { max: 5, windowSeconds: DAY },
  /** Every account used on one device. Room for a tablet the family shares. */
  deviceDay: { max: 60, windowSeconds: DAY },
  /** Guest use of one device, so that reinstalling does not start a new allowance. */
  guestDeviceDay: { max: 5, windowSeconds: DAY },
  /**
   * Help with a step has a day of its own. Taken from the plan limit, five plans a day would mean
   * that asking for help costs a guest the next plan, and people would stop asking.
   */
  unstickDay: { max: 40, windowSeconds: DAY },
  guestUnstickDay: { max: 15, windowSeconds: DAY },
  unstickDeviceDay: { max: 80, windowSeconds: DAY },
  guestUnstickDeviceDay: { max: 15, windowSeconds: DAY },
  networkHour: { max: 300, windowSeconds: HOUR },
  guestNetworkHour: { max: 120, windowSeconds: HOUR },
  /**
   * A tenth of the matching system ceiling at most. Without a daily limit one address could use
   * up the system budget by itself, and a cost guard would become a way to switch off everyone.
   */
  networkDay: { max: 1_000, windowSeconds: DAY },
  guestNetworkDay: { max: 500, windowSeconds: DAY },
  /** Clients that name no device, with or without an account. The app nearly always does. */
  unknownDeviceNetworkHour: { max: 10, windowSeconds: HOUR },
  /**
   * Safety checks for requests that will not get a plan. Someone out of plans who writes that they
   * want to hurt themselves must still be answered with support, so those requests are checked
   * too. Without a limit one account could use up the moderation service for everyone, and what
   * people write would then go unchecked.
   */
  refusedCheckHour: { max: 20, windowSeconds: HOUR },
  refusedCheckNetworkHour: { max: 200, windowSeconds: HOUR },
  /** Ceilings on the bill. Guests reach theirs first, which keeps the rest for account holders. */
  systemDay: { max: 10_000, windowSeconds: DAY },
  guestSystemDay: { max: 5_000, windowSeconds: DAY },
} as const;

type LimitName = keyof typeof RATE_LIMITS;

/** What ran out, in the only terms a client needs to choose its words. */
export type QuotaScope = 'account' | 'device' | 'network' | 'system';

export type QuotaBucket = {
  /** Key of the counter. The part before the colon names the limit, which is what Q6 groups by. */
  identifier: string;
  max: number;
  windowSeconds: number;
};

export type QuotaDecision =
  | { granted: true }
  /** `blockedBy` is the identifier of the budget that stays closed the longest. */
  | { granted: false; blockedBy: string; retryAfterSeconds: number };

export type QuotaSubject = {
  userId: string;
  isGuest: boolean;
  /** Keyed hashes: neither the device id nor the address is ever stored. */
  deviceHash: string | null;
  networkHash: string | null;
};

const SCOPES: Record<LimitName, QuotaScope> = {
  accountHour: 'account',
  accountDay: 'account',
  guestDay: 'account',
  deviceDay: 'device',
  guestDeviceDay: 'device',
  unstickDay: 'account',
  guestUnstickDay: 'account',
  unstickDeviceDay: 'device',
  guestUnstickDeviceDay: 'device',
  networkHour: 'network',
  guestNetworkHour: 'network',
  networkDay: 'network',
  guestNetworkDay: 'network',
  unknownDeviceNetworkHour: 'network',
  refusedCheckHour: 'account',
  refusedCheckNetworkHour: 'network',
  systemDay: 'system',
  guestSystemDay: 'system',
};

function bucket(name: LimitName, key: string): QuotaBucket {
  return { identifier: `${name}:${key}`, ...RATE_LIMITS[name] };
}

/** What is asked for: a plan for a task, or help with one step of a plan. */
export type QuotaPurpose = 'plan' | 'unstick';

const PERSONAL_DAYS = {
  plan: {
    account: 'accountDay',
    guest: 'guestDay',
    device: 'deviceDay',
    guestDevice: 'guestDeviceDay',
  },
  unstick: {
    account: 'unstickDay',
    guest: 'guestUnstickDay',
    device: 'unstickDeviceDay',
    guestDevice: 'guestUnstickDeviceDay',
  },
} as const satisfies Record<QuotaPurpose, Record<string, LimitName>>;

/** Every budget one request has to fit. */
export function bucketsFor(subject: QuotaSubject, purpose: QuotaPurpose = 'plan'): QuotaBucket[] {
  const days = PERSONAL_DAYS[purpose];
  const { userId, isGuest, deviceHash, networkHash } = subject;
  const buckets: QuotaBucket[] = [];

  if (isGuest) {
    buckets.push(bucket(days.guest, userId));
  } else {
    buckets.push(bucket('accountHour', userId), bucket(days.account, userId));
  }

  if (deviceHash) {
    buckets.push(bucket(days.device, deviceHash));
    if (isGuest) buckets.push(bucket(days.guestDevice, deviceHash));
  }

  if (networkHash) {
    buckets.push(bucket('networkHour', networkHash), bucket('networkDay', networkHash));
    if (isGuest) {
      buckets.push(bucket('guestNetworkHour', networkHash), bucket('guestNetworkDay', networkHash));
    }
    // Not only guests: an account costs an attacker one unverified sign-up, so leaving the device
    // out must not be a way around the device limit.
    if (!deviceHash) buckets.push(bucket('unknownDeviceNetworkHour', networkHash));
  }

  buckets.push(bucket('systemDay', 'all'));
  if (isGuest) buckets.push(bucket('guestSystemDay', 'all'));
  return buckets;
}

/** The budgets for checking the text of a request that `bucketsFor` has already refused. */
export function refusedCheckBuckets({ userId, networkHash }: QuotaSubject): QuotaBucket[] {
  const own = bucket('refusedCheckHour', userId);
  return networkHash ? [own, bucket('refusedCheckNetworkHour', networkHash)] : [own];
}

/** The scope behind a refused budget. An identifier we did not issue counts as the system's. */
export function scopeOf(identifier: string): QuotaScope {
  const name = identifier.split(':')[0];
  return Object.hasOwn(SCOPES, name) ? SCOPES[name as LimitName] : 'system';
}

/**
 * The budgets to give back when a charged request produced no plan: the person's own. The shared
 * ones stay charged, because a failed attempt may still have cost model time, and otherwise
 * provoking failures would be free.
 */
export function refundable(buckets: QuotaBucket[]): string[] {
  return buckets
    .map((entry) => entry.identifier)
    .filter((identifier) => ['account', 'device'].includes(scopeOf(identifier)));
}

/**
 * The part of an address that identifies a network. An IPv4 address is used whole. An IPv6
 * customer is handed a /64 at the least and can use a new address inside it for every request, so
 * only the first four groups count.
 */
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip;
  // An IPv4 address written as IPv6 is still that IPv4 address.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) return mapped[1];

  const [head, tail] = ip.toLowerCase().split('%')[0].split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const missing = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  const groups = [...left, ...new Array<string>(missing).fill('0'), ...right];
  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`;
}

// The app sends a SHA-256 of its device id. Anything else is not from the app.
const DEVICE_ID = /^[0-9a-f]{64}$/;

export function deviceIdOf(headers: Headers): string | null {
  const value = headers.get('x-device-id');
  return value && DEVICE_ID.test(value) ? value : null;
}
