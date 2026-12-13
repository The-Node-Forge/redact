import { createRedactor } from './redact.js';
import type { RedactOptions } from './types.js';

interface Info {
  level: string;
  message: unknown;
  [key: string | symbol]: unknown;
}

/**
 * Winston format that redacts each log entry. Put it first in `format.combine()`.
 *
 * @example
 * const logger = winston.createLogger({
 *   format: winston.format.combine(winstonRedact(), winston.format.json()),
 * });
 */
export const winstonRedact = (options?: RedactOptions) => {
  const redactor = createRedactor(options);
  return {
    transform(info: Info): Info {
      const out = redactor(info) as Info;
      // winston keeps level, message and splat args under symbol keys
      for (const sym of Object.getOwnPropertySymbols(info)) {
        out[sym] = redactor(info[sym]);
      }
      return out;
    },
  };
};
