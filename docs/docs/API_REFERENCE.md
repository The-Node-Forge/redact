---
title: API Reference
description: Functions and options.
sidebar_position: 4
---

### `redact(value, options?)`

Returns a redacted deep copy of `value`. Strings in, strings out.

### `redactString(value, options?)`

Redacts secrets found inside one string.

### `createRedactor(options?)`

Compiles the options once and returns `redactor(value)` with a
`redactor.string(value)` method.

### `pinoRedact(options?)` from `@the-node-forge/redact/pino`

Returns `{ formatters, hooks }` to spread into `pino()` options.

### `winstonRedact(options?)` from `@the-node-forge/redact/winston`

Returns a winston format. Put it first in `format.combine()`.

### Options

| Option     | Default                | Description                                                              |
| ---------- | ---------------------- | ------------------------------------------------------------------------ |
| `keys`     | `[]`                   | Extra sensitive keys (strings or regexes).                               |
| `allow`    | `[]`                   | Default keys to stop redacting.                                          |
| `paths`    | `[]`                   | Dot paths to redact; `*` matches one segment.                            |
| `detect`   | `['secrets', 'cards']` | String patterns: `secrets`, `cards`, `email`, `ssn`, `ip`, or `false`.   |
| `patterns` | `[]`                   | Extra regexes to redact inside strings.                                  |
| `censor`   | `'[REDACTED]'`         | Replacement string, or `(value, { key, path, pattern }) => replacement`. |
| `maxDepth` | `20`                   | Objects nested deeper become `[MaxDepth]`.                               |

### Exports

`REDACTED` (the default censor) and `DEFAULT_KEYS` (the built-in key list).
