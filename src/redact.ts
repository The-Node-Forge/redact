import { createKeyMatcher } from './keys.js';
import {
  BUILT_IN_PATTERNS,
  DEFAULT_DETECT,
  toGlobal,
  type Pattern,
} from './patterns.js';
import type {
  CensorContext,
  PathSegment,
  RedactOptions,
  Redactor,
} from './types.js';

export const REDACTED = '[REDACTED]';
const CIRCULAR = '[Circular]';
const MAX_DEPTH = '[MaxDepth]';
const DEFAULT_MAX_DEPTH = 20;

const isPassthrough = (value: object): boolean =>
  value instanceof Date ||
  value instanceof RegExp ||
  value instanceof ArrayBuffer ||
  ArrayBuffer.isView(value) ||
  value instanceof Promise ||
  value instanceof WeakMap ||
  value instanceof WeakSet;

export const createRedactor = (options: RedactOptions = {}): Redactor => {
  const isSensitiveKey = createKeyMatcher(options.keys, options.allow);
  const paths = (options.paths ?? []).map((p) => p.split('.'));
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH;
  const groups = options.detect === false ? [] : (options.detect ?? DEFAULT_DETECT);
  const patterns: Pattern[] = [
    ...BUILT_IN_PATTERNS.filter((p) => groups.includes(p.group as never)),
    ...(options.patterns ?? []).map((re) => ({
      name: 'custom',
      group: 'custom' as const,
      regex: toGlobal(re),
    })),
  ];
  const { censor = REDACTED } = options;

  const replace = (value: unknown, ctx: CensorContext): unknown =>
    typeof censor === 'function' ? censor(value, ctx) : censor;

  const matchesPath = (path: PathSegment[]): boolean =>
    paths.some(
      (p) =>
        p.length === path.length &&
        p.every((seg, i) => seg === '*' || seg === String(path[i])),
    );

  const scan = (
    input: string,
    key: string | undefined,
    path: PathSegment[],
  ): string => {
    let out = input;
    for (const pattern of patterns) {
      out = out.replace(pattern.regex, (...args: unknown[]) => {
        const match = args[0] as string;
        const last = args[args.length - 1];
        const named =
          typeof last === 'object' && last !== null
            ? (last as Record<string, string | undefined>)
            : undefined;
        if (pattern.validate && !pattern.validate(match)) return match;
        const secret = named?.secret ?? match;
        const ctx = { key, path, pattern: pattern.name };
        return `${named?.pre ?? ''}${String(replace(secret, ctx))}${named?.post ?? ''}`;
      });
    }
    return out;
  };

  const walk = (
    value: unknown,
    key: string | undefined,
    path: PathSegment[],
    depth: number,
    ancestors: WeakSet<object>,
  ): unknown => {
    if (typeof value === 'string')
      return patterns.length ? scan(value, key, path) : value;
    if (typeof value !== 'object' || value === null || isPassthrough(value))
      return value;
    if (ancestors.has(value)) return CIRCULAR;
    if (depth >= maxDepth) return MAX_DEPTH;

    ancestors.add(value);
    const child = (k: PathSegment, v: unknown): unknown => {
      const childPath = [...path, k];
      const childKey = typeof k === 'string' ? k : undefined;
      const sensitive =
        (childKey !== undefined && isSensitiveKey(childKey)) ||
        matchesPath(childPath);
      if (sensitive && v !== null && v !== undefined)
        return replace(v, { key: childKey, path: childPath });
      return walk(v, childKey, childPath, depth + 1, ancestors);
    };

    let result: unknown;
    if (Array.isArray(value)) {
      result = value.map((v, i) => child(i, v));
    } else if (value instanceof Map) {
      result = new Map(
        [...value].map(([k, v]) => [
          k,
          typeof k === 'string'
            ? child(k, v)
            : walk(v, undefined, path, depth + 1, ancestors),
        ]),
      );
    } else if (value instanceof Set) {
      result = new Set(
        [...value].map((v) => walk(v, undefined, path, depth + 1, ancestors)),
      );
    } else {
      const source: Record<string, unknown> =
        value instanceof Error
          ? {
              name: value.name,
              message: value.message,
              stack: value.stack,
              ...(value.cause !== undefined ? { cause: value.cause } : {}),
              ...(value as object),
            }
          : { ...value };
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(source)) out[k] = child(k, v);
      result = out;
    }
    ancestors.delete(value);
    return result;
  };

  const redactor = ((value: unknown) =>
    walk(value, undefined, [], 0, new WeakSet())) as Redactor;
  redactor.string = (value: string) => scan(value, undefined, []);
  return redactor;
};

/** Returns a redacted deep copy of `value`. */
export function redact(value: string, options?: RedactOptions): string;
export function redact(value: unknown, options?: RedactOptions): unknown;
export function redact(value: unknown, options?: RedactOptions): unknown {
  return createRedactor(options)(value);
}

/** Redacts secrets found inside a single string. */
export const redactString = (value: string, options?: RedactOptions): string =>
  createRedactor(options).string(value);
