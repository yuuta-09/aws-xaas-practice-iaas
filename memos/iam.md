# IAM メモ

設計の確定値は [docs/infra/resources.md](../docs/infra/resources.md) の「IAM」。

## `PowerUserAccess` では IAM ロールを作れない

`PowerUserAccess` の実体は「`iam:*`・`organizations:*`・`account:*` **以外**の全許可」と、ごく少数の例外。

```json
{ "Effect": "Allow", "NotAction": ["iam:*", "organizations:*", "account:*"], "Resource": "*" },
{ "Effect": "Allow", "Action": [
    "iam:CreateServiceLinkedRole", "iam:DeleteServiceLinkedRole", "iam:ListRoles",
    "organizations:DescribeOrganization", "account:ListRegions", "account:GetAccountInformation"
  ], "Resource": "*" }
```

- `iam:CreateRole` も `iam:PassRole` も例外に入っていない。なので、ロールの作成も、EC2 にロールを渡すこともできない
- `cdk bootstrap` も IAM ロールを作るので、`PowerUserAccess` だけでは通らない
- 詰まり方の例: EC2 起動ウィザードの「IAM インスタンスプロファイル」の選択肢が**空になる**（`iam:ListInstanceProfiles` がないため）。`PassRole` のエラーが出る前の段階で止まる
- `iam:ListRoles` は通るので、`aws iam list-roles` でロールが見えなければ「権限がない」のではなく「ロールが存在しない」と切り分けられる

### IAM Identity Center では用途ごとに権限セットを分ける

- 既存の権限セットにポリシーを足すと、同じ権限セットを使う他のプロジェクトにも影響する
- 用途ごとに**新しい権限セット**を作り、必要なアカウントにだけ割り当てる
  - 例: マネージドポリシー `PowerUserAccess` + 「対象を名前の接頭辞で限定した IAM 権限」のインラインポリシー
  - 不要になったら割り当てを外すだけで済む。権限セットの名前が用途を表すので監査しやすい
- `ec2:RunInstances` と `iam:PassRole` は同じセッションで要るので、IAM 用と EC2 用で権限セットを分けると起動できない。1つの権限セットに載せる
- 権限セットを編集するのは Organization の**管理アカウント**側（Identity Center がある場所）

### 限定のしかた

| 制限 | 効果 |
|---|---|
| リソースをロール名の接頭辞（例 `role/bookshelf-*`）に限定 | 他のロールに触れない |
| `iam:AttachRolePolicy` を `iam:PolicyARN` の条件で特定のポリシーに限定 | `AdministratorAccess` を付けて権限を上げることができない |
| `iam:PassRole` に `iam:PassedToService: ec2.amazonaws.com` | EC2 以外のサービスにロールを渡せない |

- `iam:CreatePolicy` と `iam:PutRolePolicy` を許可しないことが大事。これがあると任意の権限のポリシーを作って付けられるので、上の限定が意味を失う

## EC2 に付けるのはロールではなくインスタンスプロファイル

```
インスタンスプロファイル
  └── IAM ロール
        ├── 信頼ポリシー（ec2.amazonaws.com が引き受けられる）
        └── 許可ポリシー（AmazonSSMManagedInstanceCore など）
```

- コンソールはロールと同名のインスタンスプロファイルを自動で作るので意識しない。CLI では `create-instance-profile` と `add-role-to-instance-profile` を自分で呼ぶ（忘れると EC2 の選択肢に出てこない）
- **信頼ポリシー**が「誰がこのロールを引き受けられるか」を決める。これがないと許可ポリシーをいくら付けても EC2 は権限を得られない

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ec2.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
```

- EC2 は IMDS（`169.254.169.254`）から一時的な認証情報を取る。AWS が自動でローテーションするので、**EC2 の中にアクセスキーを置かなくてよい**

## Session Manager に必要なもの

`AmazonSSMManagedInstanceCore` の3つの接頭辞は、エージェントが話す3つの通信先に対応する。

| 接頭辞 | 用途 |
|---|---|
| `ssm:*`（一部） | エージェントの登録、ドキュメントの取得、インベントリ |
| `ssmmessages:*` | Session Manager の双方向チャネル（シェルはここを通る） |
| `ec2messages:*` | コマンドの受信（古いエージェントとの互換） |

- 権限があっても、**経路**（NAT Gateway か VPC エンドポイント）がなければ繋がらない。権限と経路は別の層
- NAT を使わない場合は、この3つの Interface VPC エンドポイントが必要になる
