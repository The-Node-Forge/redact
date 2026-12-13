import { redact, createRedactor, REDACTED } from '../src/index.js';

describe('key-based redaction', () => {
  it('redacts default sensitive keys at any depth', () => {
    const input = {
      user: { name: 'ada', password: 'hunter2' },
      headers: { Authorization: 'Bearer abc', cookie: 'sid=1', 'x-api-key': 'k' },
      list: [{ access_token: 't1' }, { refreshToken: 't2' }],
    };
    expect(redact(input)).toEqual({
      user: { name: 'ada', password: REDACTED },
      headers: { Authorization: REDACTED, cookie: REDACTED, 'x-api-key': REDACTED },
      list: [{ access_token: REDACTED }, { refreshToken: REDACTED }],
    });
  });

  it('matches keys regardless of case and separators', () => {
    expect(
      redact({ API_KEY: 1, apiKey: 2, 'api-key': 3, 'Client Secret': 4 }),
    ).toEqual({
      API_KEY: REDACTED,
      apiKey: REDACTED,
      'api-key': REDACTED,
      'Client Secret': REDACTED,
    });
  });

  it('matches keys that end in a sensitive word', () => {
    expect(
      redact({ dbPassword: 'x', githubToken: 'y', stripeSecretKey: 'z' }),
    ).toEqual({
      dbPassword: REDACTED,
      githubToken: REDACTED,
      stripeSecretKey: REDACTED,
    });
  });

  it('leaves look-alike keys alone', () => {
    const input = { tokenCount: 3, passenger: 'bob', secretary: 'jo', author: 'me' };
    expect(redact(input)).toEqual(input);
  });

  it('replaces a whole object under a sensitive key', () => {
    expect(redact({ credentials: { user: 'a', pass: 'b' } })).toEqual({
      credentials: REDACTED,
    });
  });

  it('keeps null and undefined under sensitive keys', () => {
    expect(redact({ password: null, token: undefined })).toEqual({
      password: null,
      token: undefined,
    });
  });

  it('does not mutate the input', () => {
    const input = { password: 'p', nested: { token: 't' } };
    const copy = structuredClone(input);
    redact(input);
    expect(input).toEqual(copy);
  });

  it('adds custom keys as strings or regexes', () => {
    const r = createRedactor({ keys: ['dob', /^internal/i] });
    expect(r({ dob: '1990', InternalId: 7, name: 'x', password: 'p' })).toEqual({
      dob: REDACTED,
      InternalId: REDACTED,
      name: 'x',
      password: REDACTED,
    });
  });

  it('allows default keys to be switched off', () => {
    expect(redact({ session: 's', password: 'p' }, { allow: ['session'] })).toEqual({
      session: 's',
      password: REDACTED,
    });
  });

  it('allows keys that only match by suffix', () => {
    expect(
      redact({ dbPassword: 'p', apiToken: 't' }, { allow: ['dbPassword'] }),
    ).toEqual({
      dbPassword: 'p',
      apiToken: REDACTED,
    });
  });

  it('redacts exact paths with wildcards', () => {
    const r = createRedactor({
      paths: ['user.email', 'req.headers.*', 'items.*.note'],
    });
    expect(
      r({
        user: { email: 'a@b.co', name: 'n' },
        req: { headers: { host: 'h', accept: 'a' }, url: '/' },
        items: [{ note: 'x', id: 1 }],
        email: 'top-level stays',
      }),
    ).toEqual({
      user: { email: REDACTED, name: 'n' },
      req: { headers: { host: REDACTED, accept: REDACTED }, url: '/' },
      items: [{ note: REDACTED, id: 1 }],
      email: 'top-level stays',
    });
  });

  it('uses a custom censor string or function', () => {
    expect(redact({ password: 'p' }, { censor: '***' })).toEqual({
      password: '***',
    });
    const r = createRedactor({
      censor: (value, ctx) => `${ctx.path.join('.')}:${String(value).length}`,
    });
    expect(r({ a: { token: 'abcd' } })).toEqual({ a: { token: 'a.token:4' } });
  });
});
