# データベース メモ

## ISBN の重複は UNIQUE 制約で判定する（事前に検索しない）

登録では、同じ ISBN があるかを先に `SELECT` せず、いきなり `INSERT` する。重複していたら PostgreSQL がエラーコード `23505`（unique_violation）を返すので、それを Repository の中で `DuplicateIsbnError` に変換する。

### 理由

- `isbn` 列は UNIQUE なので、同じキーを登録しようとすればそもそもエラーになる
- 「検索 → なければ INSERT」にしても、2つのリクエストがほぼ同時に来ると両方が検索をすり抜け、片方は UNIQUE 違反になる。つまり `23505` の扱いはどちらの方式でも必要で、重複を正しく判定しているのは制約のほう
- 判定を1か所にまとめたほうがシンプル

### 引き換えにしたもの

- 登録済みの ISBN でも、外部 API（Google Books）を1回呼んでしまう
- 待ち時間の差は小さい（DB の1往復は数 ms、外部 API は数百 ms）

### `23505` とは

- PostgreSQL の SQLSTATE（5文字のエラーコード）。`pg` ではエラーオブジェクトの `err.code` に入る
- メッセージの文字列は言語設定やバージョンで変わりうるので、判定にはコードを使う
- PostgreSQL 固有の値なので、API 側に漏らさず Repository の中で変換する

## Docker の PostgreSQL

- `POSTGRES_USER`・`POSTGRES_PASSWORD`・`POSTGRES_DB` は、データディレクトリが**空のときの初期化でだけ**使われる。あとから値を変えても反映されない。作り直すにはボリュームを消す
