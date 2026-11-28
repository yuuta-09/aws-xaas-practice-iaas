# DB 設計

DBMS: PostgreSQL 17

## テーブル `books`

テーブルはこの1つだけ。

| カラム | 型 | 制約 | 内容 |
|---|---|---|---|
| `id` | `serial` | PK | |
| `isbn` | `varchar(13)` | NOT NULL, UNIQUE | 正規化した ISBN（ハイフン・空白を除いたもの） |
| `title` | `text` | NOT NULL | |
| `authors` | `text` | NULL 可 | 著者名をカンマ区切りで連結したもの |
| `published_date` | `text` | NULL 可 | API が返す文字列そのまま（`2012`、`2012-06` など形式が揃っていないため） |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | 一覧の並び順に使う |

ISBN-10 と ISBN-13 の相互変換はしない（同じ本を別の ISBN で2回登録できてしまうが、許容する）。

## 接続

- アプリは環境変数 `DATABASE_URL` で接続先を受け取る
- データベース名: `bookshelf`
- ポート: `5432`
