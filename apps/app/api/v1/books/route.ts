import { errorResponse } from '@/app/lib/api-response';
import { listBooks, registerBook } from '@/app/lib/books/service';

/** 一覧（新しい順） */
export async function GET(request: Request) {
  try {
    return Response.json(await listBooks());
  } catch (err) {
    return errorResponse(err, request);
  }
}

/** 登録。本文は `{ "isbn": "..." }` */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    const isbn = typeof body === 'object' && body !== null && 'isbn' in body ? body.isbn : undefined;

    const book = await registerBook(isbn);
    return Response.json(book, {
      status: 201,
      headers: { Location: `/api/v1/books/${book.id}` },
    });
  } catch (err) {
    return errorResponse(err, request);
  }
}
