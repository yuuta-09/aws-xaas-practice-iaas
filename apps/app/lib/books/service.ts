import 'server-only';
import { AppError } from '@/app/lib/errors';
import { fetchBookByIsbn } from '@/app/lib/google-books';
import { normalizeIsbn } from '@/app/lib/isbn';
import { deleteBook, findBook, insertBook } from './repository';
import type { Book } from './types';

export { listBooks } from './repository';

const MAX_ID = 2_147_483_647; // serial（int4）の上限

/** URL の `{id}` を数値にする。数値として正しくなければ、該当する本はないものとして扱う */
function parseId(raw: string): number {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_ID) {
    throw new AppError('BOOK_NOT_FOUND', '指定した本は見つかりません');
  }
  return id;
}

/**
 * ISBN から書誌情報を取得して登録する。
 * @param rawIsbn リクエストで受け取った値（型は未確認）
 * @throws {AppError} `INVALID_ISBN` / `ISBN_NOT_FOUND` / `EXTERNAL_API_ERROR` / `DUPLICATE_ISBN`
 */
export async function registerBook(rawIsbn: unknown): Promise<Book> {
  const isbn = typeof rawIsbn === 'string' ? normalizeIsbn(rawIsbn) : null;
  if (!isbn) {
    throw new AppError('INVALID_ISBN', 'ISBN は13桁、または10桁で入力してください');
  }

  const found = await fetchBookByIsbn(isbn);
  if (!found) {
    throw new AppError('ISBN_NOT_FOUND', 'この ISBN の本は見つかりませんでした');
  }

  return insertBook(found);
}

/**
 * @throws {AppError} `BOOK_NOT_FOUND`: 該当する本がないとき
 */
export async function getBook(rawId: string): Promise<Book> {
  const book = await findBook(parseId(rawId));
  if (!book) throw new AppError('BOOK_NOT_FOUND', '指定した本は見つかりません');
  return book;
}

/**
 * @throws {AppError} `BOOK_NOT_FOUND`: 該当する本がないとき
 */
export async function removeBook(rawId: string): Promise<void> {
  const deleted = await deleteBook(parseId(rawId));
  if (!deleted) throw new AppError('BOOK_NOT_FOUND', '指定した本は見つかりません');
}
