/** API 仕様で定めたエラーコード */
export type ErrorCode =
  | 'INVALID_ISBN'
  | 'BOOK_NOT_FOUND'
  | 'ISBN_NOT_FOUND'
  | 'DUPLICATE_ISBN'
  | 'EXTERNAL_API_ERROR';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  INVALID_ISBN: 400,
  BOOK_NOT_FOUND: 404,
  ISBN_NOT_FOUND: 404,
  DUPLICATE_ISBN: 409,
  EXTERNAL_API_ERROR: 502,
};

/**
 * 利用者に返すことを想定したエラー。API ではコードに対応するステータスで返す。
 * これ以外の例外は想定外のエラーとして 500 になる。
 */
export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }

  /** このエラーを返すときの HTTP ステータス */
  get status(): number {
    return STATUS_BY_CODE[this.code];
  }
}
