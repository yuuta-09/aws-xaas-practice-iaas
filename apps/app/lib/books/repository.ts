import 'server-only';
import { DatabaseError } from 'pg';
import { getDb } from '@/app/lib/db';
import { AppError } from '@/app/lib/errors';
import type { Book, NewBook } from './types';

/** PostgreSQL の一意制約違反（SQLSTATE） */
const UNIQUE_VIOLATION = '23505';

type BookRow = {
  id: number;
  isbn: string;
  title: string;
  authors: string | null;
  published_date: string | null;
  created_at: Date;
};

const COLUMNS = 'id, isbn, title, authors, published_date, created_at';

function toBook(row: BookRow): Book {
  return {
    id: row.id,
    isbn: row.isbn,
    title: row.title,
    authors: row.authors === null ? null : row.authors.split(',').map((a) => a.trim()),
    publishedDate: row.published_date,
    createdAt: row.created_at.toISOString(),
  };
}

/**
 * 登録済みの本をすべて取得する。
 * @returns 登録日時の新しい順に並べた本の一覧
 */
export async function listBooks(): Promise<Book[]> {
  const db = await getDb();
  const { rows } = await db.query<BookRow>(
    `SELECT ${COLUMNS} FROM books ORDER BY created_at DESC, id DESC`,
  );
  return rows.map(toBook);
}

/**
 * ID を指定して本を1冊取得する。
 * @returns 見つかった本。存在しなければ `null`
 */
export async function findBook(id: number): Promise<Book | null> {
  const db = await getDb();
  const { rows } = await db.query<BookRow>(`SELECT ${COLUMNS} FROM books WHERE id = $1`, [id]);
  return rows[0] ? toBook(rows[0]) : null;
}

/**
 * 本を保存する。
 * @returns 保存した本（`id` と `createdAt` が入ったもの）
 * @throws {AppError} `DUPLICATE_ISBN`: 同じ ISBN の本がすでに登録されているとき
 */
export async function insertBook(book: NewBook): Promise<Book> {
  const db = await getDb();
  try {
    const { rows } = await db.query<BookRow>(
      `INSERT INTO books (isbn, title, authors, published_date)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [book.isbn, book.title, book.authors?.join(', ') ?? null, book.publishedDate],
    );
    return toBook(rows[0]);
  } catch (err) {
    if (err instanceof DatabaseError && err.code === UNIQUE_VIOLATION) {
      throw new AppError('DUPLICATE_ISBN', 'この ISBN はすでに登録されています', { cause: err });
    }
    throw err;
  }
}

/**
 * ID を指定して本を削除する。
 * @returns 削除したら `true`、該当する本がなければ `false`
 */
export async function deleteBook(id: number): Promise<boolean> {
  const db = await getDb();
  const { rowCount } = await db.query('DELETE FROM books WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
