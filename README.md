# HTTP 418 — I'm a Teapot Roulette

ティーポットにお茶を入れるゲーム。

[ルーレットで遊ぶ](https://http-418-roulette.sas-logarithm-delta.workers.dev/)

*A roulette mini-game that serves real HTTP 200, 206 and 418 responses. Black tea? Yes. Green tea? Reluctantly. Coffee? Nope.*

## 概要

HTTPステータスコード `418 I'm a teapot` をモチーフにしたジョーク・ミニゲームです。

ルーレットを回して、ティーポットに紅茶、コーヒー豆、または緑茶を渡します。紅茶なら大喜び、コーヒーなら拒否。緑茶なら……まあいいだろう。

自分でルーレットを止めると、サーバーが停止マスに対応する **本物の HTTP 200／206／418** を返します。ブラウザのDevToolsにあるNetworkタブでも確認できます。

## 遊び方

1. タイトル画面で「はじめる」を押し、「回す」でルーレットを回す。
2. 好きなタイミングで「止める」を押す。盤面はあと1周しながら減速する。
3. 針の下のマスが決まり、その番号をサーバーに送る。
4. 結果画面でティーポットの反応を楽しむ。「もう一度遊ぶ」でルーレットへ戻れる。

| 結果 | マス数 | HTTPステータス | ティーポットの反応 |
| --- | ---: | --- | --- |
| 🫖 紅茶 | 3〜8 | `200 OK` | 紅茶なら大歓迎！ |
| ☕ コーヒー豆 | 残り3〜8 | `418 I'm a teapot` | コーヒーは勘弁 |
| 🍵 緑茶 | 1 | `206 Partial Content` | 緑茶なら…まあいいだろう |

プレイごとに、緑茶を1マス確保し、紅茶の数を3〜8から等確率で選びます。残りはコーヒー豆です。同じ飲み物が3マス以上連続しないように並べ、緑茶を挟む場所と盤面の向きを変えます。「回す」前に今回のマス数を確認できます。停止結果はプレイヤーがボタンを押すタイミングで決まります。

## API

`POST /api/brew`

JSONで停止位置 `slot`（0〜11の整数）と、その回の `board`（飲み物IDを並べた12要素の配列）を送ります。サーバーは盤面とマス番号を検証し、対応するHTTPステータス、JSON、`X-Teapot-Mood` ヘッダーを返します。入力が無効な場合は400です。

| result | HTTP Status | X-Teapot-Mood |
| --- | --- | --- |
| `black_tea` | 200 | `happy` |
| `coffee` | 418 | `annoyed` |
| `green_tea` | 206 | `reluctant` |

### レスポンス例：コーヒー豆

```http
HTTP/1.1 418 I'm a teapot
Content-Type: application/json
X-Teapot-Mood: annoyed
Cache-Control: no-store
```

```json
{
  "status": 418,
  "result": "coffee",
  "message": "コーヒーは勘弁",
  "image": "/assets/teapot_coffee.webp",
  "slot": 0
}
```

`slot` は針の下で停止したマスの番号（0〜11、盤面の初期状態で12時の位置から時計回り）です。この例では送った盤面の0番が `coffee` です。

緑茶の206は「渋々茶渋」のジョークです。本来の206は範囲リクエストへの部分応答ですが、このゲームでは完全なJSONを返すため、意図的にHTTPの本来の意味から外しています。

418は通信障害ではなく、ゲームの抽選結果です。HTTP/2・HTTP/3では理由句ではなく数値ステータスコードで確認してください。

## 技術スタック

- Next.js（App Router / Route Handlers）
- React / TypeScript
- Canvas / CSS Modules
- vinext
- Cloudflare Workers / Wrangler
- WebP画像

フロントエンドとAPIは同一オリジンで配信し、DBや認証は用いません。Cloudflare Workers Freeで公開しています。

## 開発

Voltaで指定バージョン（`package.json` の `volta`）を選択し、`npm ci` で依存パッケージを入れます。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | vinextの開発サーバー（`http://localhost:3001`） |
| `npm run typecheck` | ルート型の生成と `tsc --noEmit` |
| `npm run build` | Workers向けビルド（`dist/`） |
| `npm run preview` | ビルド結果をWranglerのローカルWorker（`http://127.0.0.1:8787`）で起動 |
| `npm run storybook` / `npm run build-storybook` | Storybookの起動（`http://localhost:6006`）／静的ビルド |
| `npm run test:e2e` | 起動済みのWorkerに対してPlaywrightを実行 |
| `npm run test:local` | ビルドして専用のローカルWorker（`http://127.0.0.1:8790`）を起動し、Playwrightを実行して終了 |

`npm run preview` はビルド時点のファイルで起動します。再ビルドした後はpreviewを再起動してください。デプロイ用のスクリプトは用意していません。公開はアカウントとプランを確認し、承認を得てから行います（`AGENTS.md`）。

主なファイル：

- `lib/brew.ts`：12マスの定義、結果ごとのステータス・メッセージ・画像、マス番号と応答の検証
- `lib/wheel.ts`：盤面の角度計算
- `app/api/brew/route.ts`：`POST /api/brew`
- `app/_components/`：盤面（Canvas）、回転ボタン、結果表示、エラー表示、ゲーム画面とそのStory
- `public/assets/`：結果画像（WebP）

### タイトル・結果画像

提供画像は内容で対応付け、`node scripts/convert-images.mjs` でWebPに変換します。結果画像は768×768、タイトル画像は1440×810です。元のJPEGは変更しません。

| 元画像 | 内容 | 変換後 |
| --- | --- | --- |
| `200.jpeg` | 紅茶、「紅茶なら大歓迎！」 | `public/assets/teapot_black_tea.webp` |
| `418.jpeg` | コーヒー、「コーヒーは勘弁」 | `public/assets/teapot_coffee.webp` |
| `206.jpeg` | 緑茶、「緑茶なら…まあいいだろう」 | `public/assets/teapot_green_tea.webp` |
| `top.jpeg` | タイトル画面 | `public/assets/teapot_title.webp` |

再変換する場合は元のJPEGと開発依存の `sharp` が必要です。通常のビルドは `public/assets/` のWebPを使用します。

## 動作検証

- **Storybookは、画面とパーツの品質を保つために使います。** 盤面、回転ボタン、結果表示、エラー表示を、実装したコンポーネントのまま個別に確認します。待機中・回転中・3種類の結果・再試行できるエラーをStoryとして残し、PCとスマホの幅で見た目、文字の読みやすさ、ボタンの状態を確認します。起動は `npm run storybook`、ビルドは `npm run build-storybook` です。
- **Playwrightは、画面検証と動作検証に使います。** ブラウザでルーレットを操作し、停止位置と結果表示の一致、連打防止、通信失敗後の再試行を確認します。E2Eでは実際の画面からWorkerへリクエストを送り、応答と画面表示が一致することを確認します。実APIのテストでは200・206・418とヘッダー、JSON本文を検証します。

Playwrightは `npm run test:e2e` で起動済みのWorker（既定は `http://127.0.0.1:8787`）を検証します。別のURLは `PLAYWRIGHT_BASE_URL` で指定します。`npm run test:local` はビルドと専用Workerの起動・停止まで行います。初回はブラウザを `npx playwright install chromium` でセットアップします。

| Playwrightプロジェクト | 対象 | 通信 |
| --- | --- | --- |
| `unit` | `tests/unit`：マス数、抽選、応答の検証、角度計算 | なし |
| `api` | `tests/e2e/brew.spec.ts`：実APIの200・206・418、ヘッダー、JSON | 実Worker |
| `ui-desktop` / `ui-mobile` | `tests/ui`：3結果、停止位置、連打、エラーと再試行、レイアウト | `page.route` の固定応答 |
| `e2e-desktop` / `e2e-mobile` | 画面から実APIを呼び、応答と表示の一致、画像配信を確認。デスクトップでは実際の206応答をブラウザ内の `fetch` でも検証 | 実Worker |

PCは1280×800のDesktop Chrome、モバイルはPixel 7のエミュレーションです。`--project=ui-mobile` のように個別に実行できます。

Storybookの全Storyが描画エラーなく表示されるかは、`npm run storybook` を起動した状態で `node scripts/check-storybook.mjs` を実行して確認できます。起動中のWorkerが返す200・206・418の生のヘッダーと本文は `node scripts/probe-brew.mjs [URL]` で表示できます。

## 開発状況

2026-12-26にCloudflare Workers Freeへ初回公開しました。公開環境でもブラウザとAPIの動作を確認済みです。

- [x] 企画・ゲーム仕様
- [x] API仕様・技術構成の決定
- [x] 結果画像3種類の準備
- [x] 開発環境・APIの実装
- [x] ルーレットUI・画像・通信処理の実装
- [x] Cloudflare Workersでの公開と公開環境での検証

[公開手順と検証結果](docs/deployment.md)

設計の全体像は [ゲーム設計](docs/design.md)、APIと検証の詳細は [実装仕様](docs/implementation-contract.md) を参照してください。

## ライセンス

本プロジェクトは [MIT License](LICENSE) で公開しています。

## 参考

- [RFC 9110 §15.3.7 — 206 Partial Content](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.7)
- [RFC 2324 — Hyper Text Coffee Pot Control Protocol (HTCPCP/1.0)](https://www.rfc-editor.org/rfc/rfc2324)
- [Cloudflare Workers — Next.js](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)

---

I'm a teapot. Not a coffee pot.
