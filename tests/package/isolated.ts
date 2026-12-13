import {
  createRedactor,
  redact,
  redactString,
  type RedactOptions,
} from '@the-node-forge/redact';

const options: RedactOptions = { keys: ['dob'], detect: ['secrets', 'email'] };
const r = createRedactor(options);
const a: unknown = r({ dob: 1 });
const b: unknown = redact({ password: 'p' });
const c: string = redactString('x');
export default [a, b, c];

import { pinoRedact } from '@the-node-forge/redact/pino';
import { winstonRedact } from '@the-node-forge/redact/winston';

export const adapters = [pinoRedact(), winstonRedact({ detect: false })];
