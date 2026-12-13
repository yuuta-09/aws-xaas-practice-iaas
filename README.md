# aws-xaas-practice-iaas

蔵書管理アプリを **EC2 + Auto Scaling** で構築する学習プロジェクトです。

同じアプリを IaaS / PaaS / CaaS / FaaS の4つの形で AWS に載せて比較する
[aws-xaas-practice-overview](https://github.com/yuuta-09/aws-xaas-practice-overview) のうち、**IaaS 構成**を担当します。

## アプリ：蔵書管理

本を登録して一覧する、最小限の Web アプリです（詳細は [docs/app/requirements.md](docs/app/requirements.md)）。

- 書籍の登録（ISBN を入力すると、Google Books API からタイトル・著者を自動で補完する）
- 一覧の表示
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
[Auto Scaling Group（2台固定）/ EC2 + Docker] ── private subnet (AZ-a / AZ-c)
   │        │
   │        └──▶ [NAT Gateway（1台）] ── public subnet ──▶ IGW ──▶ Google Books API / ECR / SSM
   ▼
[RDS PostgreSQL（シングル AZ）] ── DB subnet (AZ-a / AZ-c)
```

![AWS 構成図](docs/infra/figures/aws-architecture.drawio.png)

構成図の元ファイル: [docs/infra/figures/aws-architecture.drawio](docs/infra/figures/aws-architecture.drawio)

| コンポーネント | 役割 |
|---|---|
| ALB | ブラウザからの入口。プライベートサブネットの EC2 2台へ振り分ける |
| Auto Scaling Group | EC2 を常に2台（各 AZ に1台）に保つ。台数を増減させるためではなく、障害時の自動復旧のため |
| NAT Gateway | プライベートサブネットからインターネットへ出るための出口。費用を抑えるため1台だけ置く |
| RDS | データの保存先。シングル AZ 構成 |
| ECR | アプリの Docker イメージの保管場所。手元でビルドして push し、EC2 は起動時に pull する |
| Session Manager | EC2 への接続手段。SSH キーや踏み台を使わない |

## 技術スタック

| 分類 | 採用 |
|---|---|
| アプリ | Next.js |
| DB | PostgreSQL |
| 実行環境 | Docker（ローカル開発・EC2 とも） |
| イメージの保管 | Amazon ECR |
| IaC | AWS CDK |
| OS | Amazon Linux 2023 |

## ディレクトリ構成

```
.
├── apps/                        # Web アプリ（Next.js）
├── docs/
│   ├── app/
│   │   └── requirements.md      # Web アプリの要件（機能・画面・環境変数）
│   ├── db/
│   │   └── schema.md            # DB 設計（テーブル定義）
│   └── infra/
│       ├── network.md           # ネットワーク設計（VPC・サブネット・ルートテーブル・SG）
│       ├── resources.md         # リソース設計（ALB・ASG・RDS・IAM）と料金の目安
│       └── figures/
│           ├── aws-architecture.drawio      # 構成図（draw.io）
│           └── aws-architecture.drawio.png  # 構成図（画像）
├── infra/                       # AWS CDK のコード
├── compose.yaml                 # ローカル開発用の PostgreSQL
└── README.md
```

## 設計ドキュメント

| 分類 | ドキュメント |
|---|---|
| Web アプリ | [docs/app/requirements.md](docs/app/requirements.md) |
| DB | [docs/db/schema.md](docs/db/schema.md) |
| インフラ | [docs/infra/network.md](docs/infra/network.md)、[docs/infra/resources.md](docs/infra/resources.md) |

## ライセンス

学習用のため未設定。
