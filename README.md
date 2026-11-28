# aws-xaas-practice-iaas

蔵書管理アプリを **EC2 + Auto Scaling** で構築する学習プロジェクトです。

同じアプリを IaaS / PaaS / CaaS / FaaS の4つの形で AWS に載せて比較する
[aws-xaas-practice-overview](https://github.com/yuuta-09/aws-xaas-practice-overview) のうち、**IaaS 構成**を担当します。

## アプリ：蔵書管理

本を登録・検索する簡単な Web アプリです。

- 書籍の登録（ISBN を入力すると、Google Books API からタイトル・著者を自動で補完する）
- 一覧・詳細の表示
- 削除

Google Books API はサーバー側（EC2）から呼び出し、NAT Gateway を経由して外部へ出ます。

## 構成（最終形）

```
Browser
   │
   ▼
[Internet Gateway]
   │
   ▼
[ALB] ── public subnet (AZ-a / AZ-c)
   │
   ▼
[Auto Scaling Group（1台固定）/ EC2 + Docker] ── private subnet (AZ-a / AZ-c)
   │        │
   │        └──▶ [NAT Gateway] ── public subnet ──▶ IGW ──▶ Google Books API
   ▼
[RDS PostgreSQL] ── DB subnet (AZ-a / AZ-c)
```

| コンポーネント | 役割 |
|---|---|
| ALB | ブラウザからの入口。プライベートサブネットの EC2 へ転送する |
| Auto Scaling Group | EC2 を常に1台に保つ。台数を増やすためではなく、EC2 が壊れたときに自動で作り直すために使う |
| NAT Gateway | プライベートサブネットからインターネットへ出るための出口 |
| RDS | データの保存先。最初は EC2 上の PostgreSQL コンテナで動かし、あとから RDS に移す |
| Session Manager | EC2 への接続手段。SSH キーや踏み台を使わない |

## 技術スタック

| 分類 | 採用 |
|---|---|
| アプリ | Next.js |
| DB | PostgreSQL（Docker → Amazon RDS） |
| 実行環境 | Docker（ローカル開発・EC2 とも） |
| IaC | AWS CDK |
| OS | Amazon Linux 2023 |

## ライセンス

学習用のため未設定。
