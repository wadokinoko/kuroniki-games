# くろニキGAMES

みんなで共有できるゲームポータルです。  
GitHub + Cloudflare Pages で無料デプロイできます。

## 機能

- ゲーム一覧（ローカル固定 + みんなで追加した共有ゲーム）
- 人気ランキング（プレイ回数で並び替え）
- リアルタイム風チャット
- 管理者だけがゲームを追加・削除できる（パスワード認証）

## デプロイ手順（GitHub → Cloudflare Pages）

### 1. GitHub にリポジトリを作る

1. GitHub で新しいリポジトリを作成（例: `kuroniki-games`）
2. このフォルダの中身を全部 push する

```bash
git init
git add .
git commit -m "くろニキGAMES initial"
git branch -M main
git remote add origin https://github.com/あなたのユーザー名/kuroniki-games.git
git push -u origin main
```

### 2. Cloudflare で KV を作る

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) にログイン
2. 左メニュー **Workers & Pages** → **KV**
3. **Create a namespace** をクリック
4. 名前を `kuroniki-games-kv` などにして作成
5. 作成後に表示される **Namespace ID** をコピー

### 3. Cloudflare Pages に接続

1. **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. GitHub リポジトリを選択
3. 設定例:
   - Framework preset: **None**
   - Build command: （空でOK）
   - Build output directory: `/` （または `.`）
4. **Save and Deploy**

### 4. 環境変数と KV バインドを設定

デプロイ後、プロジェクトの **Settings** から:

#### Environment variables
- 変数名: `ADMIN_PASSWORD`
- 値: 好きなパスワード（例: `my-secret-pass`）
- Production / Preview 両方に設定

#### KV namespace bindings
- Variable name: `KV`
- KV namespace: 先ほど作った `kuroniki-games-kv`

設定後 **Retry deployment** か再デプロイしてください。

### 5. 動作確認

- サイトにアクセス
- 右下の「＋」ボタン → 設定したパスワードでログイン
- ゲームを追加できるか確認
- チャットやランキングも動くか確認

## ローカルで開発する場合

```bash
npm install
npx wrangler login
# KV を作った後
npx wrangler pages dev . --kv=KV
```

ブラウザで `http://localhost:8788` が開きます。

## 注意点

- 管理者パスワードは必ず環境変数 `ADMIN_PASSWORD` で設定してください（デフォルトは `changeme`）
- チャットは最新100件まで保持します
- プレイ回数は URL 単位で集計されます
- 無料枠の範囲で十分動きます

## ファイル構成

```
├── index.html              # フロントエンド一式
├── functions/
│   ├── _lib.js             # 共通処理（KV・認証など）
│   └── api/
│       ├── games.js        # GET/POST /api/games
│       ├── games/[id].js   # DELETE /api/games/:id
│       ├── admin/
│       │   ├── login.js
│       │   └── logout.js
│       ├── play.js         # POST /api/play
│       ├── plays.js        # GET /api/plays
│       └── chat.js         # GET/POST /api/chat
├── wrangler.toml
├── package.json
└── README.md
```

楽しいゲームライフを！
