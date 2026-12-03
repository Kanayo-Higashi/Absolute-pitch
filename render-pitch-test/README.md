# 絶対音感テスト（Render + GitHub デプロイ用）

音を聴いて音名を当てる単音テスト（固定20問）と、任意の和音テスト（10問）、
簡単な音楽経験アンケートをまとめた、研究データ収集用のWebアプリです。
ログイン不要で、誰でもURLから回答でき、回答はサーバー側のデータベースに匿名で保存されます。

## 構成

```
server.js        Express サーバー（静的ページの配信 + データ保存API）
public/index.html  フロントエンド（音声生成・テスト進行・結果表示）
render.yaml      Render の Blueprint（Webサービス + Postgresを自動構築）
package.json     依存パッケージ
.env.example     ローカル実行用の環境変数サンプル
```

## デプロイ手順（GitHub → Render）

1. このフォルダの中身を、新しく作ったGitHubリポジトリにpushする。
   ```
   git init
   git add .
   git commit -m "init"
   git branch -M main
   git remote add origin <あなたのリポジトリURL>
   git push -u origin main
   ```
2. [Render](https://render.com) にログインし、「New +」→「Blueprint」を選択。
3. 先ほどのGitHubリポジトリを選ぶと、`render.yaml` が自動的に読み込まれ、
   Webサービス（`absolute-pitch-test`）と無料のPostgresデータベース（`absolute-pitch-db`）が
   セットで作成される。
4. デプロイが完了すると、`https://absolute-pitch-test-xxxx.onrender.com` のようなURLが発行される。
   これが参加者に配るテストのURL。
5. 管理用の `ADMIN_KEY` は自動生成される。Renderのダッシュボード →
   対象のサービス → 「Environment」タブで値を確認できる。

## データの確認・ダウンロード

- JSON形式（全件）：
  `https://<あなたのURL>/api/export?key=<ADMIN_KEY>`
- CSV形式（1行＝1人、集計値のみ。生の試行データはJSON版にのみ含まれる）：
  `https://<あなたのURL>/api/export?key=<ADMIN_KEY>&format=csv`

`ADMIN_KEY` を知っている人だけが結果を見られる、簡易的な保護です。
URLを他人に教えないよう注意してください。

## ローカルで試す場合

```
npm install
cp .env.example .env   # DATABASE_URL を自分のPostgresに書き換える
npm start
```
`http://localhost:3000` で動作確認できます。

## 注意点（運用前に確認してください）

- **無料プランのPostgresには期限があります。** Renderの無料データベースは
  作成から90日で停止する仕様になっているため、長期間データを集める場合は、
  有料プランへの切り替えか、定期的に `/api/export` でバックアップを取ることを
  強くおすすめします。
- **無料のWebサービスはアクセスがないとスリープします。** しばらく誰も
  アクセスしていないと次回アクセス時に起動まで数十秒かかることがあります。
  研究用途であれば問題になりにくいですが、念のため共有時に伝えておくとよいです。
- 不正な連続送信（botなど）を防ぐ仕組みは今のところ入れていません。必要であれば
  レート制限やreCAPTCHAの追加を検討してください。
- 回答データに個人を特定できる情報は含めていませんが、アクセス元IPアドレスは
  Render側のログに一時的に残る場合があります。
