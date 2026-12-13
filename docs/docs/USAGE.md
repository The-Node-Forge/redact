---
title: Usage
description: Examples and options.
sidebar_position: 3
---

### Redact an object

```ts
import { redact } from '@the-node-forge/redact';

redact({ user: 'ada', password: 'hunter2', note: 'key AKIAIOSFODNN7EXAMPLE' });
// { user: 'ada', password: '[REDACTED]', note: 'key [REDACTED]' }
```

### Redact a string

```ts
import { redactString } from '@the-node-forge/redact';

redactString('postgres://admin:s3cret@db:5432/app');
// 'postgres://admin:[REDACTED]@db:5432/app'
```

### Configure once, reuse

```ts
import { createRedactor } from '@the-node-forge/redact';

const scrub = createRedactor({
  keys: ['dob'],
  paths: ['req.headers.*'],
  detect: ['secrets', 'cards', 'email'],
  censor: '***',
});

scrub(payload);
scrub.string(line);
```

### pino

```ts
import pino from 'pino';
import { pinoRedact } from '@the-node-forge/redact/pino';

const logger = pino({ ...pinoRedact() });
```

### winston

```ts
import winston from 'winston';
import { winstonRedact } from '@the-node-forge/redact/winston';

const logger = winston.createLogger({
  format: winston.format.combine(winstonRedact(), winston.format.json()),
  transports: [new winston.transports.Console()],
});
```
