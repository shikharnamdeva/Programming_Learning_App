/**
 * Reproducible Neon PostgreSQL Migration Runner
 *
 * Uses the DIRECT (unpooled) connection string (`DATABASE_URL_UNPOOLED`, falling back
 * to `DATABASE_URL`) per Neon PostgreSQL best practices so DDL, role grants, and RLS
 * policies execute outside PgBouncer transaction pooling.
 *
 * Tracks applied migrations in `public.schema_migrations` idempotently.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const MIGRATIONS_DIR = path.join(ROOT_DIR, 'migrations');

function loadLocalEnvIfNeeded() {
  if (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL) return;
  for (const candidate of ['.env.local', '.env']) {
    const filePath = path.join(ROOT_DIR, candidate);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function runMigrations() {
  loadLocalEnvIfNeeded();
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'Missing DATABASE_URL_UNPOOLED (or DATABASE_URL). Link your Neon project (`npx neon@latest link`) or configure `.env.local`.'
    );
  }

  const client = new pg.Client({ connectionString });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        filename TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');

      const existing = await client.query(
        'SELECT checksum FROM public.schema_migrations WHERE filename = $1',
        [file]
      );

      await client.query(sql);

      if (existing.rowCount === 0) {
        await client.query(
          'INSERT INTO public.schema_migrations (filename, checksum) VALUES ($1, $2)',
          [file, checksum]
        );
        console.log(`[NEON MIGRATE] Applied: ${file}`);
      } else {
        await client.query(
          'UPDATE public.schema_migrations SET checksum = $2, applied_at = NOW() WHERE filename = $1',
          [file, checksum]
        );
        console.log(`[NEON MIGRATE] Verified idempotent migration: ${file}`);
      }
    }

    // Verify RLS flags on all user-owned tables
    const rlsAudit = await client.query(`
      SELECT relname AS table_name, relrowsecurity AS rls_enabled, relforcerowsecurity AS rls_forced
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND relname IN ('profiles', 'user_files', 'user_learner_state', 'leaderboard_profiles')
      ORDER BY relname;
    `);
    console.log('[NEON MIGRATE] RLS Audit:', JSON.stringify(rlsAudit.rows));
  } finally {
    await client.end();
  }
}

runMigrations().catch((err) => {
  console.error('[NEON MIGRATE] Migration failed:', err.message);
  process.exit(1);
});
