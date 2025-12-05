import pino from 'pino';
import pinoHttp from 'pino-http';

const level = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

export const logger = pino({
  level,
  transport: process.env.NODE_ENV === 'production' ? undefined : { target: 'pino-pretty' },
  redact: {
    paths: ['req.headers.authorization', 'password'],
    remove: true
  }
});

export const httpLogger = pinoHttp({
  logger,
  customLogLevel: (res, err) => {
    const status = res.statusCode ?? 500;
    if (status >= 500 || err) return 'error';
    if (status >= 400) return 'warn';
    return 'info';
  }
});

