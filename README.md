<div align="center">

# redact

[![npm](https://img.shields.io/npm/v/@the-node-forge/redact.svg)](https://www.npmjs.com/package/@the-node-forge/redact)
[![CI](https://github.com/The-Node-Forge/redact/actions/workflows/ci.yaml/badge.svg)](https://github.com/The-Node-Forge/redact/actions/workflows/ci.yaml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

[Documentation](https://the-node-forge.github.io/redact/)

</div>

Keep secrets and PII out of your logs. `redact` returns a deep copy of any value with
sensitive fields and embedded secrets replaced, so you can log request bodies,
headers, errors and config without leaking passwords, tokens or card numbers.

- **Zero dependencies**, ESM and CommonJS, full TypeScript types
- Redacts by **key name** (`password`, `apiKey`, `Authorization`, `x-api-key`,
  `dbPassword`, ...), by **path** (`req.headers.*`) and by **value** (JWTs, bearer
  tokens, AWS / GitHub / Stripe / Slack / OpenAI / Anthropic / Google keys, private
  keys, URL credentials, card numbers)
- Optional PII detection: emails, US SSNs, IPv4 addresses
- Handles circular references, errors (including `cause`), `Map`, `Set` and class
  instances, and never mutates its input
- Drop-in adapters for **pino** and **winston**

## Installation

```sh
npm install @the-node-forge/redact
```

Requires Node.js 22 or later.

## Usage

```ts
import { redact } from '@the-node-forge/redact';

redact({
  user: 'ada',
  password: 'hunter2',
  headers: { Authorization: 'Bearer eyJhbGciOi...' },
  note: 'retrying with key AKIAIOSFODNN7EXAMPLE',
});
// {
//   user: 'ada',
//   password: '[REDACTED]',
//   headers: { Authorization: '[REDACTED]' },
//   note: 'retrying with key [REDACTED]'
// }
```

Strings are scanned too, and only the secret part is replaced:

```ts
import { redactString } from '@the-node-forge/redact';

redactString('postgres://admin:s3cret@db:5432/app');
// 'postgres://admin:[REDACTED]@db:5432/app'

redactString('GET /callback?code=1&access_token=abc123');
// 'GET /callback?code=1&access_token=[REDACTED]'
```

### Reuse a configured redactor

`createRedactor` compiles the options once. Use it on hot paths such as logging.

```ts
import { createRedactor } from '@the-node-forge/redact';

const scrub = createRedactor({
  keys: ['dob', /^internal/i],
  paths: ['req.headers.*', 'items.*.note'],
  detect: ['secrets', 'cards', 'email'],
});

scrub(payload);
scrub.string(line);
```

### Options

| Option     | Type                                                            | Default                | Description                                                                     |
| ---------- | --------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------- |
| `keys`     | `(string \| RegExp)[]`                                          | `[]`                   | Extra sensitive keys. Strings match ignoring case, `-`, `_`, `.` and spaces.    |
| `allow`    | `string[]`                                                      | `[]`                   | Default keys to stop redacting, e.g. `['session']`.                             |
| `paths`    | `string[]`                                                      | `[]`                   | Exact dot paths to redact. `*` matches one segment; array indexes are segments. |
| `detect`   | `('secrets' \| 'cards' \| 'email' \| 'ssn' \| 'ip')[] \| false` | `['secrets', 'cards']` | Patterns to look for inside strings. `false` turns string scanning off.         |
| `patterns` | `RegExp[]`                                                      | `[]`                   | Extra patterns to redact inside strings.                                        |
| `censor`   | `string \| (value, ctx) => unknown`                             | `'[REDACTED]'`         | Replacement. A function gets the original value and `{ key, path, pattern }`.   |
| `maxDepth` | `number`                                                        | `20`                   | Objects nested deeper than this become `[MaxDepth]`.                            |

A key is sensitive when it matches a default name (see `DEFAULT_KEYS`) or ends with
`password`, `secret`, `token`, `apikey`, `privatekey`, `secretkey` or `accesskey`, so
`githubToken` and `stripeSecretKey` are caught while `tokenCount` and `secretary` are
not. Values under sensitive keys are replaced whole, unless they are `null` or
`undefined`.

### Partial masking

```ts
const r = createRedactor({
  censor: (value) => `****${String(value).slice(-4)}`,
});

r({ cardNumber: '4242424242424242' }); // { cardNumber: '****4242' }
```

### Special values

- Circular references become `'[Circular]'`.
- Errors become plain objects with `name`, `message`, `stack`, `cause` and their own
  properties, all redacted.
- `Map` and `Set` are copied with redacted values; class instances are copied as
  plain objects.
- `Date`, `RegExp`, `Buffer` and typed arrays pass through unchanged.

## Logger adapters

### pino

```ts
import pino from 'pino';
import { pinoRedact } from '@the-node-forge/redact/pino';

const logger = pino({ ...pinoRedact() });

logger.info({ password: 'p', user: 'ada' }, 'login with ghp_...');
// {"password":"[REDACTED]","user":"ada","msg":"login with [REDACTED]",...}
```

`pinoRedact` sets `formatters.log` and `hooks.logMethod`. If you already use either,
call `createRedactor` inside your own.

### winston

```ts
import winston from 'winston';
import { winstonRedact } from '@the-node-forge/redact/winston';

const logger = winston.createLogger({
  format: winston.format.combine(winstonRedact(), winston.format.json()),
  transports: [new winston.transports.Console()],
});
```

Put `winstonRedact()` first in `combine()` so later formats only see redacted data.

Both adapters take the same options as `createRedactor`.

## Limits

Pattern matching catches well-known secret formats, not every secret. Treat `redact`
as a safety net and keep sensitive values out of logs by design where you can.

## License

MIT
