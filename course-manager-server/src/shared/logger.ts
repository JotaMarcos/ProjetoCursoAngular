import { pino, type Logger } from 'pino';

export type { Logger };

// JSON em stdout (12-Factor). Segredos e dados pessoais nunca vão para o log (LGPD, OWASP Logging Cheat Sheet).
export function createLogger(level: string): Logger {
  return pino({
    level,
    base: { service: 'course-manager-api' },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: ['password', 'email', '*.password', '*.email', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      censor: '[omitido]'
    }
  });
}
