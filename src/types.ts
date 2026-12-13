export type DetectGroup = 'secrets' | 'cards' | 'email' | 'ssn' | 'ip';

export type PathSegment = string | number;

export interface CensorContext {
  /** Key of the value being replaced, if it has one. */
  key: string | undefined;
  /** Path from the root to the value. */
  path: PathSegment[];
  /** Name of the pattern that matched, for values found inside strings. */
  pattern?: string;
}

/** Replacement text, or a function that returns the replacement. */
export type Censor = string | ((value: unknown, ctx: CensorContext) => unknown);

export interface RedactOptions {
  /** Extra sensitive key names (matched ignoring case, `-`, `_`, `.` and spaces) or regexes. */
  keys?: (string | RegExp)[];
  /** Default sensitive keys to stop redacting. */
  allow?: string[];
  /** Exact dot paths to redact, `*` matches any one segment, e.g. `req.headers.*`. */
  paths?: string[];
  /** Pattern groups to look for inside strings, or `false` to skip string scanning. Defaults to `['secrets', 'cards']`. */
  detect?: DetectGroup[] | false;
  /** Extra regexes to redact inside strings. */
  patterns?: RegExp[];
  /** Replacement value. Defaults to `[REDACTED]`. */
  censor?: Censor;
  /** Objects nested deeper than this become `[MaxDepth]`. Defaults to 20. */
  maxDepth?: number;
}

export interface Redactor {
  (value: string): string;
  (value: unknown): unknown;
  /** Redacts patterns inside a single string. */
  string(value: string): string;
}
