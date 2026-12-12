import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type { DatabaseHealth } from '@shared/types';
import { MIGRATIONS } from './migrations';
import { logger } from '../services/logger';

let dbInstance: Database.Database | null = null;
let resolvedDbPath = '';
let resolvedUserDataPath = '';
let lastInitError: string | null = null;

export function runMigrations(db: Database.Database): {
  schemaVersion: number;
  appliedMigrations: string[];
} {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare('SELECT version, name FROM schema_migrations ORDER BY version ASC')
    .all() as Array<{ version: number; name: string }>;

  const appliedVersions = new Set(appliedRows.map((row) => row.version));

  const applyMigration = db.transaction((version: number, name: string, sql: string) => {
    db.exec(sql);
    db.prepare(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)'
    ).run(version, name, new Date().toISOString());
  });

  for (const migration of MIGRATIONS) {
    if (!appliedVersions.has(migration.version)) {
      logger.info('Database', `Applying migration v${migration.version}: ${migration.name}`);
      applyMigration(migration.version, migration.name, migration.up);
      appliedRows.push({ version: migration.version, name: migration.name });
    }
  }

  const schemaVersion =
    appliedRows.length > 0 ? appliedRows[appliedRows.length - 1].version : 0;

  return {
    schemaVersion,
    appliedMigrations: appliedRows.map((row) => row.name),
  };
}

export function initializeDatabaseAtPath(dbPath: string, userDataPath = ''): DatabaseHealth {
  resolvedDbPath = dbPath;
  resolvedUserDataPath = userDataPath;
  lastInitError = null;

  try {
    const dbDir = path.dirname(dbPath);
    fs.mkdirSync(dbDir, { recursive: true });

    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');

    runMigrations(db);

    dbInstance = db;
    logger.info('Database', 'SQLite database initialized successfully', { dbPath });

    return getDatabaseHealth();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    lastInitError = message;
    dbInstance = null;
    logger.error('Database', 'Failed to initialize SQLite database', { dbPath, error: err });

    return {
      status: 'error',
      path: dbPath,
      schemaVersion: 0,
      appliedMigrations: [],
      tableCount: 0,
      inUserData: isPathInsideDir(dbPath, userDataPath),
      errorMessage: message,
    };
  }
}

export function initializeDatabase(userDataPath: string): DatabaseHealth {
  const dbPath = path.join(userDataPath, 'data', 'group-publisher.db');
  return initializeDatabaseAtPath(dbPath, userDataPath);
}

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    throw new Error(lastInitError ?? 'Database has not been initialized');
  }
  return dbInstance;
}

export function getDatabasePath(): string {
  return resolvedDbPath;
}

export function getDatabaseHealth(): DatabaseHealth {
  const inUserData = isPathInsideDir(resolvedDbPath, resolvedUserDataPath);

  if (!dbInstance) {
    return {
      status: 'error',
      path: resolvedDbPath,
      schemaVersion: 0,
      appliedMigrations: [],
      tableCount: 0,
      inUserData,
      errorMessage: lastInitError ?? 'Database is not initialized',
    };
  }

  try {
    const appliedRows = dbInstance
      .prepare('SELECT version, name FROM schema_migrations ORDER BY version ASC')
      .all() as Array<{ version: number; name: string }>;

    const tableCountRow = dbInstance
      .prepare(
        "SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
      )
      .get() as { count: number };

    const schemaVersion =
      appliedRows.length > 0 ? appliedRows[appliedRows.length - 1].version : 0;

    return {
      status: 'ready',
      path: resolvedDbPath,
      schemaVersion,
      appliedMigrations: appliedRows.map((r) => r.name),
      tableCount: tableCountRow.count,
      inUserData,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Database', 'Database health check failed', { error: err });
    return {
      status: 'error',
      path: resolvedDbPath,
      schemaVersion: 0,
      appliedMigrations: [],
      tableCount: 0,
      inUserData,
      errorMessage: message,
    };
  }
}

export function closeDatabase(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
      logger.info('Database', 'SQLite database closed cleanly');
    } catch (err) {
      logger.error('Database', 'Error while closing SQLite database', { error: err });
    } finally {
      dbInstance = null;
    }
  }
}

function isPathInsideDir(targetPath: string, parentDir: string): boolean {
  if (!targetPath || !parentDir) return false;
  const relative = path.relative(path.resolve(parentDir), path.resolve(targetPath));
  return Boolean(relative) && !relative.startsWith('..') && !path.isAbsolute(relative);
}
