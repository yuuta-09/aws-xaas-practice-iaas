import 'server-only';
import { AppError } from '@/app/lib/errors';
import type { NewBook } from '@/app/lib/books/types';

const ENDPOINT = 'https://www.googleapis.com/books/v1/volumes';
const TIMEOUT_MS = 5_000;

type VolumesResponse = {
  totalItems?: number;
  items?: {
    volumeInfo?: {
      title?: string;
      authors?: string[];
      publishedDate?: string;
    };
  }[];
};

/**
 * エラー応答の本文を、ログ用の1行に要約する。
 * Google の API は `{ error: { status, message } }` を返すので、その2つを取り出す。
 */
async function summarizeErrorBody(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  try {
    const { error } = JSON.parse(text) as { error?: { status?: string; message?: string } };
    if (error?.status || error?.message) {
      return [error.status, error.message].filter(Boolean).join(' ');
    }
  } catch {
    // JSON でなければ本文をそのまま使う
  }
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

/**
 * Google Books API で ISBN を検索し、1件目の書誌情報を返す。
 *
 * このアプリで外部（インターネット）へ出ていく通信はここだけ。必ずサーバー側から呼ぶ。
 * @param isbn 正規化済みの ISBN
 * @returns 書誌情報。該当する本がなければ `null`
 * @throws {AppError} `EXTERNAL_API_ERROR`: API に届かない、タイムアウトした、エラーが返ったとき
 */
export async function fetchBookByIsbn(isbn: string): Promise<NewBook | null> {
  const params = new URLSearchParams({ q: `isbn:${isbn}` });
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  if (apiKey) params.set('key', apiKey);

  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}?${params}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new AppError('EXTERNAL_API_ERROR', '書誌情報の取得先に接続できませんでした', {
      cause: err,
    });
  }

  if (!res.ok) {
    // 原因（回数制限、キーが無効など）をログで追えるよう、応答の要約を cause に残す
    throw new AppError(
      'EXTERNAL_API_ERROR',
      `書誌情報の取得先がエラーを返しました（${res.status}）`,
      { cause: `Google Books API ${res.status}: ${await summarizeErrorBody(res)}` },
    );
  }

  const data = (await res.json()) as VolumesResponse;
  const info = data.items?.[0]?.volumeInfo;
  if (!info?.title) return null;

  return {
    isbn,
    title: info.title,
    authors: info.authors?.length ? info.authors : null,
    publishedDate: info.publishedDate ?? null,
  };
}
