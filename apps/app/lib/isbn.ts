/**
 * ISBN からハイフンと空白を取り除き、形式を確かめる。
 * @param input 利用者が入力した ISBN
 * @returns 正規化した ISBN。13桁の数字、または10桁（最後の1文字だけ `X` も可）でなければ `null`
 */
export function normalizeIsbn(input: string): string | null {
  const isbn = input.replace(/[\s-]/g, '').toUpperCase();
  return /^\d{13}$/.test(isbn) || /^\d{9}[\dX]$/.test(isbn) ? isbn : null;
}
