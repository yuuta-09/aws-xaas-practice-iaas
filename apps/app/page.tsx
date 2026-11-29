import { connection } from 'next/server';
import { listBooks } from '@/app/lib/books/service';
import { Bookshelf } from './bookshelf';

export default async function Home() {
  // リクエストのたびに DB から読む（ビルド時に事前描画しない）
  await connection();
  const books = await listBooks();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-12">
      <h1 className="text-2xl font-semibold">Bookshelf</h1>
      <Bookshelf initialBooks={books} />
    </main>
  );
}
