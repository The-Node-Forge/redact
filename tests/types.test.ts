import { redact, REDACTED } from '../src/index.js';

describe('special values', () => {
  it('handles circular references', () => {
    const a: Record<string, unknown> = { name: 'a', password: 'p' };
    a.self = a;
    expect(redact(a)).toEqual({ name: 'a', password: REDACTED, self: '[Circular]' });
  });

  it('keeps repeated non-circular references', () => {
    const shared = { v: 1 };
    expect(redact({ a: shared, b: shared })).toEqual({ a: { v: 1 }, b: { v: 1 } });
  });

  it('turns errors into plain objects with redacted fields', () => {
    const err = Object.assign(new Error(`bad token ghp_${'a'.repeat(36)}`), {
      code: 'E1',
      apiKey: 'k',
    });
    const out = redact(err) as Record<string, unknown>;
    expect(out.name).toBe('Error');
    expect(out.message).toBe(`bad token ${REDACTED}`);
    expect(out.code).toBe('E1');
    expect(out.apiKey).toBe(REDACTED);
    expect(String(out.stack)).not.toContain('ghp_');
  });

  it('includes an error cause', () => {
    const err = new Error('outer', { cause: new Error('inner') });
    const out = redact(err) as { cause: { message: string } };
    expect(out.cause.message).toBe('inner');
  });

  it('passes dates, buffers and primitives through', () => {
    const date = new Date(0);
    const buf = Buffer.from('x');
    const out = redact({ date, buf, n: 1, b: true, big: 10n }) as Record<
      string,
      unknown
    >;
    expect(out.date).toBe(date);
    expect(out.buf).toBe(buf);
    expect(out).toMatchObject({ n: 1, b: true, big: 10n });
  });

  it('redacts maps and sets', () => {
    const out = redact({
      m: new Map<string, unknown>([
        ['token', 't'],
        ['name', 'n'],
      ]),
      s: new Set([`ghp_${'a'.repeat(36)}`]),
    }) as { m: Map<string, unknown>; s: Set<string> };
    expect(out.m.get('token')).toBe(REDACTED);
    expect(out.m.get('name')).toBe('n');
    expect([...out.s]).toEqual([REDACTED]);
  });

  it('stops at maxDepth', () => {
    expect(redact({ a: { b: { c: 1 } } }, { maxDepth: 2 })).toEqual({
      a: { b: '[MaxDepth]' },
    });
  });

  it('copies class instances as plain objects', () => {
    class User {
      constructor(
        public name: string,
        public password: string,
      ) {}
    }
    expect(redact(new User('a', 'p'))).toEqual({ name: 'a', password: REDACTED });
  });
});
