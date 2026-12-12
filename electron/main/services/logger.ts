import fs from 'node:fs';
import path from 'node:path';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

const SENSITIVE_KEY_PATTERN = /(password|passwd|cookie|token|secret|authorization|session|credential)/i;
const MAX_LOG_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return '[Truncated]';
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    return value.length > 1000 ? `${value.slice(0, 1000)}...[truncated]` : value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack ? value.stack.split('\n').slice(0, 8).join('\n') : undefined,
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = sanitizeValue(val, depth + 1);
      }
    }
    return result;
  }
  return value;
}

class AppLogger {
  private logFilePath: string | null = null;

  public initialize(userDataPath: string): string {
    const logsDir = path.join(userDataPath, 'logs');
    fs.mkdirSync(logsDir, { recursive: true });
    this.logFilePath = path.join(logsDir, 'app.log');
    this.rotateIfNeeded();
    return this.logFilePath;
  }

  public getLogFilePath(): string {
    return this.logFilePath ?? '';
  }

  public info(scope: string, message: string, meta?: unknown): void {
    this.write('INFO', scope, message, meta);
  }

  public warn(scope: string, message: string, meta?: unknown): void {
    this.write('WARN', scope, message, meta);
  }

  public error(scope: string, message: string, meta?: unknown): void {
    this.write('ERROR', scope, message, meta);
  }

  private rotateIfNeeded(): void {
    if (!this.logFilePath) return;
    try {
      if (fs.existsSync(this.logFilePath)) {
        const stats = fs.statSync(this.logFilePath);
        if (stats.size > MAX_LOG_SIZE_BYTES) {
          const backupPath = `${this.logFilePath}.1`;
          if (fs.existsSync(backupPath)) {
            fs.unlinkSync(backupPath);
          }
          fs.renameSync(this.logFilePath, backupPath);
        }
      }
    } catch {
      // Ignore rotation failures to avoid blocking app startup
    }
  }

  private write(level: LogLevel, scope: string, message: string, meta?: unknown): void {
    const timestamp = new Date().toISOString();
    const sanitizedMeta = meta !== undefined ? sanitizeValue(meta) : undefined;
    const entry =
      sanitizedMeta !== undefined
        ? `[${timestamp}] [${level}] [${scope}] ${message} | ${JSON.stringify(sanitizedMeta)}`
        : `[${timestamp}] [${level}] [${scope}] ${message}`;

    if (level === 'ERROR') {
      console.error(entry);
    } else if (level === 'WARN') {
      console.warn(entry);
    } else {
      console.log(entry);
    }

    if (this.logFilePath) {
      try {
        fs.appendFileSync(this.logFilePath, `${entry}\n`, 'utf8');
      } catch {
        // Avoid cascading errors if filesystem is temporarily unavailable
      }
    }
  }
}

export const logger = new AppLogger();
