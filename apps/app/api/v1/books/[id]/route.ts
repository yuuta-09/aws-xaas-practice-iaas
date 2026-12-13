import type { NextRequest } from 'next/server';
import { errorResponse } from '@/app/lib/api-response';
import { getBook, removeBook } from '@/app/lib/books/service';

type Context = RouteContext<'/api/v1/books/[id]'>;

/** 詳細取得 */
export async function GET(request: NextRequest, ctx: Context) {
  try {
    const { id } = await ctx.params;
    return Response.json(await getBook(id));
  } catch (err) {
    return errorResponse(err, request);
  }
}

/** 削除 */
export async function DELETE(request: NextRequest, ctx: Context) {
  try {
    const { id } = await ctx.params;
    await removeBook(id);
    return new Response(null, { status: 204 });
  } catch (err) {
    return errorResponse(err, request);
  }
}
