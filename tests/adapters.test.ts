import { Writable } from 'node:stream';
import pino from 'pino';
import winston from 'winston';

import { REDACTED } from '../src/index.js';
import { pinoRedact } from '../src/pino.js';
import { winstonRedact } from '../src/winston.js';

const token = `ghp_${'a'.repeat(36)}`;

const capture = () => {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _enc, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  return { lines, stream };
};

describe('pino', () => {
  it('redacts fields, messages and format args', () => {
    const { lines, stream } = capture();
    const logger = pino({ ...pinoRedact() }, stream);
    logger.info(
      { user: 'ada', password: 'p', nested: { apiKey: 'k' } },
      `using ${token}`,
    );
    logger.info('token %s', token);
    const [first, second] = lines.map((l) => JSON.parse(l));
    expect(first).toMatchObject({
      user: 'ada',
      password: REDACTED,
      nested: { apiKey: REDACTED },
      msg: `using ${REDACTED}`,
    });
    expect(second.msg).toBe(`token ${REDACTED}`);
  });

  it('still serializes errors', () => {
    const { lines, stream } = capture();
    const logger = pino({ ...pinoRedact() }, stream);
    logger.error({ err: new Error(`failed with ${token}`) }, 'boom');
    const entry = JSON.parse(lines[0] ?? '{}');
    expect(entry.err.message).toBe(`failed with ${REDACTED}`);
    expect(entry.err.stack).not.toContain(token);
  });
});

describe('winston', () => {
  it('redacts fields, messages and splat args', () => {
    const { lines, stream } = capture();
    const logger = winston.createLogger({
      format: winston.format.combine(
        winstonRedact(),
        winston.format.splat(),
        winston.format.json(),
      ),
      transports: [new winston.transports.Stream({ stream })],
    });
    logger.info(`using ${token}`, { password: 'p', user: 'ada' });
    logger.info('token %s', token);
    const [first, second] = lines.map((l) => JSON.parse(l));
    expect(first).toMatchObject({
      level: 'info',
      message: `using ${REDACTED}`,
      password: REDACTED,
      user: 'ada',
    });
    expect(second.message).toBe(`token ${REDACTED}`);
  });
});
