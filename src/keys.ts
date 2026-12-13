export const normalizeKey = (key: string): string =>
  key.toLowerCase().replace(/[\s._-]/g, '');

export const DEFAULT_KEYS = [
  'password',
  'passwd',
  'pwd',
  'pass',
  'secret',
  'token',
  'apikey',
  'apisecret',
  'authorization',
  'proxyauthorization',
  'cookie',
  'setcookie',
  'session',
  'sessionid',
  'sid',
  'credentials',
  'creditcard',
  'cardnumber',
  'ccnumber',
  'cvv',
  'cvc',
  'pin',
  'otp',
  'ssn',
  'signature',
  'privatekey',
  'secretkey',
  'accesskey',
  'clientsecret',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'authtoken',
];

const SUFFIXES = [
  'password',
  'passwd',
  'secret',
  'token',
  'apikey',
  'privatekey',
  'secretkey',
  'accesskey',
];

export const createKeyMatcher = (
  extra: (string | RegExp)[] = [],
  allow: string[] = [],
): ((key: string) => boolean) => {
  const allowed = new Set(allow.map(normalizeKey));
  const exact = new Set(
    [...DEFAULT_KEYS, ...extra.filter((k): k is string => typeof k === 'string')]
      .map(normalizeKey)
      .filter((k) => !allowed.has(k)),
  );
  const suffixes = SUFFIXES.filter((s) => !allowed.has(s));
  const regexes = extra.filter((k): k is RegExp => k instanceof RegExp);

  return (key) => {
    const n = normalizeKey(key);
    if (allowed.has(n)) return false;
    if (exact.has(n)) return true;
    if (suffixes.some((s) => n.endsWith(s))) return true;
    return regexes.some((re) => {
      re.lastIndex = 0;
      return re.test(key);
    });
  };
};
