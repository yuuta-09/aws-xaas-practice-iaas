import 'server-only';
import { AppError } from '@/app/lib/errors';

/**
 * エラーの原因を、ログ用の1行にする。
 * 通信エラー（`fetch failed` など）は、さらに内側の原因のコード（`ENOTFOUND` など）も添える。
 */
function describeCause(cause: unknown): string {
  if (cause instanceof Error) {
    const inner = cause.cause as { code?: string; message?: string } | undefined;
    const detail = inner?.code ?? inner?.message;
    return `${cause.name}: ${cause.message}${detail ? ` (${detail})` : ''}`;
  }
  return String(cause);
}

/**
 * 例外を API 仕様のエラー JSON（`{ error: { code, message } }`）に変換し、ログを1行出す。
 *
 * - `AppError`: 想定内のエラー。4xx は info、5xx（外部 API の失敗など）は warn で原因も同じ行に出す
 * - それ以外: 想定外のエラー。error でスタックトレースごと出し、500 で返す
 * @param err 捕まえた例外
 * @param request ログにメソッドとパスを出すためのリクエスト
 */
export function errorResponse(err: unknown, request: Request): Response {
  const where = `${request.method} ${new URL(request.url).pathname}`;

  if (err instanceof AppError) {
    const line = `[api] ${where} -> ${err.status} ${err.code}: ${err.message}`;
    if (err.status >= 500) {
      const cause = err.cause === undefined ? '' : ` (cause: ${describeCause(err.cause)})`;
      console.warn(line + cause);
    } else {
      console.info(line);
    }
    return Response.json(
      { error: { code: err.code, message: err.message } },
      { status: err.status },
    );
  }

  console.error(`[api] ${where} -> 500 INTERNAL_ERROR`, err);
  return Response.json(
    { error: { code: 'INTERNAL_ERROR', message: 'サーバーでエラーが発生しました' } },
    { status: 500 },
  );
}
