/**
 * ロードバランサの死活監視用。プロセスが応答できれば 200 を返す。
 * DB や外部 API には接続しない。
 */
export function GET() {
  return Response.json({ status: 'ok' });
}
