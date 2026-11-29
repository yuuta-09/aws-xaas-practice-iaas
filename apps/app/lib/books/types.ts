/**
 * 登録済みの本。API が返す JSON の形と一致する。
 */
export type Book = {
  /** DB が採番する ID */
  id: number;
  /** ハイフン・空白を除いた ISBN（10桁または13桁） */
  isbn: string;
  title: string;
  /** 著者名の一覧。取得できなければ `null` */
  authors: string[] | null;
  /**
   * 出版日。Google Books API が返す文字列そのままで、形式はそろっていない（`2012`、`2012-06` など）。
   * 取得できなければ `null`
   */
  publishedDate: string | null;
  /** 登録日時（ISO 8601 形式の文字列） */
  createdAt: string;
};

/**
 * 本を登録するときの入力。`id` と `createdAt` は DB が決めるので含まない。
 */
export type NewBook = Omit<Book, 'id' | 'createdAt'>;
