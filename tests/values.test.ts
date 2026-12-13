import { redact, redactString, REDACTED } from '../src/index.js';

const jwt =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U';

describe('value-based redaction', () => {
  it.each([
    ['jwt', `token is ${jwt} ok`, `token is ${REDACTED} ok`],
    [
      'bearer',
      'Authorization: Bearer abcdef123456',
      `Authorization: Bearer ${REDACTED}`,
    ],
    ['basic', 'Basic dXNlcjpwYXNzd29yZA==', `Basic ${REDACTED}`],
    ['aws key id', 'key AKIAIOSFODNN7EXAMPLE used', `key ${REDACTED} used`],
    ['github', `ghp_${'a'.repeat(36)}`, REDACTED],
    ['github fine-grained', `github_pat_${'A1'.repeat(20)}`, REDACTED],
    ['stripe', `sk_live_${'x'.repeat(24)}`, REDACTED],
    ['stripe webhook', `whsec_${'x'.repeat(32)}`, REDACTED],
    ['slack', 'xoxb-1234567890-abcdefghij', REDACTED],
    ['anthropic', `sk-ant-api03-${'x'.repeat(40)}`, REDACTED],
    ['openai', `sk-proj-${'x'.repeat(40)}`, REDACTED],
    ['google', `AIza${'x'.repeat(35)}`, REDACTED],
    [
      'private key',
      '-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----',
      REDACTED,
    ],
    [
      'url credentials',
      'postgres://admin:s3cret@db:5432/app',
      `postgres://admin:${REDACTED}@db:5432/app`,
    ],
    [
      'url credentials without user',
      'redis://:pa55@cache:6379',
      `redis://:${REDACTED}@cache:6379`,
    ],
    [
      'query params',
      'https://x.io/cb?code=1&access_token=abc&api_key=def#top',
      `https://x.io/cb?code=1&access_token=${REDACTED}&api_key=${REDACTED}#top`,
    ],
    ['card', 'card 4242 4242 4242 4242 declined', `card ${REDACTED} declined`],
  ])('redacts %s', (_name, input, expected) => {
    expect(redactString(input)).toBe(expected);
  });

  it('ignores digit runs that fail the luhn check', () => {
    expect(redactString('order 1234567812345678')).toBe('order 1234567812345678');
  });

  it('scans strings under any key and at the top level', () => {
    expect(redact({ msg: `auth ${jwt}`, list: [`x ${jwt}`] })).toEqual({
      msg: `auth ${REDACTED}`,
      list: [`x ${REDACTED}`],
    });
    expect(redact(`t=${jwt}`)).toBe(`t=${REDACTED}`);
  });

  it('leaves pii alone unless asked', () => {
    const s = 'ada@example.com from 10.0.0.1 ssn 123-45-6789';
    expect(redactString(s)).toBe(s);
    expect(redactString(s, { detect: ['email', 'ip', 'ssn'] })).toBe(
      `${REDACTED} from ${REDACTED} ssn ${REDACTED}`,
    );
  });

  it('can turn value scanning off', () => {
    expect(redact({ msg: jwt, password: 'p' }, { detect: false })).toEqual({
      msg: jwt,
      password: REDACTED,
    });
  });

  it('accepts custom patterns', () => {
    expect(redactString('id ACME-1234 ok', { patterns: [/ACME-\d+/] })).toBe(
      `id ${REDACTED} ok`,
    );
  });

  it('passes the matched text and pattern name to a censor function', () => {
    const out = redactString(`sk_live_${'x'.repeat(24)}`, {
      censor: (value, ctx) => `[${ctx.pattern}:${String(value).slice(0, 7)}]`,
    });
    expect(out).toBe('[stripe:sk_live]');
  });
});
