'use client';

import { useState, type FormEvent } from 'react';
import type { Book } from '@/app/lib/books/types';

/** エラー応答の本文からメッセージを取り出す。JSON でなければステータスから作る */
async function readErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body.error?.message) return body.error.message;
  } catch {
    // 本文が JSON でない（ロードバランサが返したエラーなど）
  }
  return `エラーが発生しました（${res.status}）`;
}

/**
 * 登録フォームと一覧。登録・削除は REST API（/api/v1/books）を呼ぶ。
 */
export function Bookshelf({ initialBooks }: { initialBooks: Book[] }) {
  const [books, setBooks] = useState(initialBooks);
  const [isbn, setIsbn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setRegistering(true);
    try {
      const res = await fetch('/api/v1/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isbn }),
      });
      if (!res.ok) {
        setError(await readErrorMessage(res));
        return;
      }
      const book = (await res.json()) as Book;
      setBooks((prev) => [book, ...prev]);
      setIsbn('');
    } catch {
      setError('サーバーに接続できませんでした');
    } finally {
      setRegistering(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/v1/books/${id}`, { method: 'DELETE' });
      // 404 はすでに消えているので、一覧からも消してよい
      if (!res.ok && res.status !== 404) {
        setError(await readErrorMessage(res));
        return;
      }
      setBooks((prev) => prev.filter((b) => b.id !== id));
    } catch {
      setError('サーバーに接続できませんでした');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <form onSubmit={handleRegister} className="flex gap-2">
        <label className="flex items-center gap-2">
          ISBN
          <input
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            placeholder="978-4-87311-565-8"
            required
            className="w-56 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <button
          type="submit"
          disabled={registering}
          className="rounded bg-zinc-900 px-4 py-1 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {registering ? '登録中…' : '登録'}
        </button>
      </form>

      <p role="alert" className="min-h-6 text-sm text-red-600">
        {error}
      </p>

      {books.length === 0 ? (
        <p className="text-zinc-500">まだ本が登録されていません。</p>
      ) : (
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-300 dark:border-zinc-700">
              <th className="py-2">タイトル</th>
              <th className="py-2">著者</th>
              <th className="py-2">出版日</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <tr key={book.id} className="border-b border-zinc-200 dark:border-zinc-800">
                <td className="py-2 pr-4">{book.title}</td>
                <td className="py-2 pr-4">{book.authors?.join(', ') ?? '—'}</td>
                <td className="py-2 pr-4">{book.publishedDate ?? '—'}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(book.id)}
                    disabled={deletingId === book.id}
                    className="rounded border border-zinc-300 px-3 py-1 text-sm disabled:opacity-50 dark:border-zinc-700"
                  >
                    削除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
