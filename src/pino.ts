import { createRedactor } from './redact.js';
import type { RedactOptions } from './types.js';

type LogMethod = (...args: unknown[]) => void;

/**
 * Pino options that redact the merged log object and any string arguments.
 *
 * @example
 * const logger = pino({ ...pinoRedact() });
 */
export const pinoRedact = (options?: RedactOptions) => {
  const redactor = createRedactor(options);
  return {
    formatters: {
      log: (object: Record<string, unknown>) =>
        redactor(object) as Record<string, unknown>,
    },
    hooks: {
      logMethod(this: unknown, args: unknown[], method: LogMethod) {
        method.apply(
          this,
          args.map((arg) => (typeof arg === 'string' ? redactor.string(arg) : arg)),
        );
      },
    },
  };
};
