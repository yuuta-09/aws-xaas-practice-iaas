import 'server-only';
import { Pool } from 'pg';

/**
 * 開発サーバではファイルを保存するたびにモジュールが読み込み直されるので、
 * Pool を globalThis に置いて使い回す（読み込み直しのたびに接続が増えるのを防ぐ）。
 */
const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  schemaReady?: Promise<void>;
};

/** スキーマ作成を複数のサーバで同時に走らせないためのロック ID（任意の定数） */
const SCHEMA_LOCK_ID = 20261129;

const CREATE_BOOKS_TABLE = `
  CREATE TABLE IF NOT EXISTS books (
    id             serial      PRIMARY KEY,
    isbn           varchar(13) NOT NULL UNIQUE,
    title          text        NOT NULL,
    authors        text,
    published_date text,
    created_at     timestamptz NOT NULL DEFAULT now()
  )
`;

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('環境変数 DATABASE_URL が設定されていません');
  }

  const pool = new Pool({
    connectionString,
    // DB に届かないときに、リクエストを長く待たせず失敗させる
    connectionTimeoutMillis: 5_000,
  });
  // 待機中の接続が切れたとき（DB の再起動など）にプロセスごと落ちないようにする
  pool.on('error', (err) => {
    console.error('PostgreSQL の待機中の接続でエラーが発生しました', err);
  });
  return pool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [SCHEMA_LOCK_ID]);
    await client.query(CREATE_BOOKS_TABLE);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/**
 * テーブルが作成済みの Pool を返す。
 *
 * 最初に呼ばれたときに接続し、`books` テーブルがなければ作る。
 * 呼ばれるまで接続しないので、`next build` の時点では DB も `DATABASE_URL` もいらない。
 * @throws {Error} `DATABASE_URL` が未設定のとき、DB に接続できないとき
 */
export async function getDb(): Promise<Pool> {
  const pool = (globalForDb.pgPool ??= createPool());
  globalForDb.schemaReady ??= ensureSchema(pool).catch((err) => {
    // 失敗したら次の呼び出しでやり直す
    globalForDb.schemaReady = undefined;
    throw err;
  });
  await globalForDb.schemaReady;
  return pool;
}
