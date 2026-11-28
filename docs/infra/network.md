# ネットワーク設計

構成図:
![AWSアーキテクチャ図](figures/aws-architecture.drawio.png)

リージョン: 東京（`ap-northeast-1`）

## 1. VPC

| 項目 | 値 |
|---|---|
| CIDR | `10.0.0.0/16` |

## 2. サブネット

| 名前 | AZ | 種類 | CIDR | 使えるIP数 | 置くもの |
|---|---|---|---|---|---|
| public-a | `ap-northeast-1a` | パブリック | `10.0.0.0/20` | 4091(5個はAWSが予約している) | ALB(ENI), NAT Gateway |
| public-c | `ap-northeast-1c` | パブリック | `10.0.16.0/20` | 4091 | ALB(ENI) |
| private-a | `ap-northeast-1a` | プライベート | `10.0.32.0/20` | 4091 | EC2 |
| private-c | `ap-northeast-1c` | プライベート | `10.0.48.0/20` | 4091 | EC2 |
| db-a | `ap-northeast-1a` | DB | `10.0.64.0/20` | 4091 | RDS |
| db-c | `ap-northeast-1c` | DB | `10.0.80.0/20` | 4091 | （なし。DB サブネットグループのため） |

## 3. ルートテーブル

| ルートテーブル名 | 関連付けるサブネット |
|---|---|
| rtb-public | public-a, public-c |
| rtb-private | private-a, private-c |
| rtb-db | db-a, db-c |

### rtb-public

| 送信先 | ターゲット |
|---|---|
| `10.0.0.0/16` | Local |
| `0.0.0.0/0` | igw-id |

### rtb-private

| 送信先 | ターゲット |
|---|---|
| `10.0.0.0/16` | Local |
| `0.0.0.0/0` | nat-gateway-id |

### rtb-db

| 送信先 | ターゲット |
|---|---|
| `10.0.0.0/16` | Local |

## 4. ゲートウェイ

| リソース | 置き場所 | 付けるもの |
|---|---|---|
| Internet Gateway | VPC | なし（VPC にアタッチするだけ） |
| NAT Gateway | public-subnet-a | Elastic IP |

## 5. セキュリティグループ

| SG 名 | 付けるリソース |
|---|---|
| sg-alb | ALB |
| sg-ec2 | EC2 |
| sg-rds | RDS |

### sg-alb

| プロトコル | ポート | ソース |
|---|---|---|
| TCP | 80 | `0.0.0.0/0` |

### sg-ec2

| プロトコル | ポート | ソース |
|---|---|---|
| TCP | 3000 | sg-alb |

### sg-rds

| プロトコル | ポート | ソース |
|---|---|---|
| TCP | 5432 | sg-ec2 |

### アウトバウンドルール

SG はステートフルなので、**受けたリクエストへの応答**はアウトバウンドルールがなくても返せる。
アウトバウンドルールが決めるのは、**そのリソースが自分から始める通信**だけ。

| SG | 設定 | 自分から始める通信 | 理由 |
|---|---|---|---|
| sg-alb | デフォルト（全許可） | ALB → EC2（TCP 3000。リクエストの転送とヘルスチェック） | 絞るなら「TCP 3000 → sg-ec2」だけでよいが、ALB の通信先は EC2 しかないので全許可のままにする |
| sg-ec2 | デフォルト（全許可） | EC2 → Google Books API / ECR / SSM（TCP 443）、EC2 → RDS（TCP 5432） | 外部への 443 が必要で、宛先の IP を固定できない。絞るなら「TCP 443 → `0.0.0.0/0`」と「TCP 5432 → sg-rds」 |
| sg-rds | **ルールなし** | なし | RDS は EC2 への応答しかしないので、許可する通信がない。`rtb-db` に外への経路がないことと合わせて、二重に塞ぐ |
