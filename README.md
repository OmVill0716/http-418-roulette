# HTTP 418 — I'm a Teapot Roulette

ティーポットにお茶を入れるゲーム。

*A roulette mini-game that serves real HTTP 200, 206 and 418 responses. Black tea? Yes. Green tea? Reluctantly. Coffee? Nope.*

## 概要

HTTPステータスコード `418 I'm a teapot` をモチーフにしたジョーク・ミニゲームです。

ルーレットを回して、ティーポットに紅茶、コーヒー豆、または緑茶を渡します。紅茶なら大喜び、コーヒーなら拒否。緑茶なら……まあいいだろう。

このゲームでは、画面上の演出だけでなく、サーバーが実際に抽選を行い、結果に応じて **本物の HTTP 200／206／418** を返します。ブラウザの開発者ツール（DevTools）の Network タブを開いて遊ぶと、もう一つの楽しみ方ができます。

## 遊び方

1. ルーレットを回す。
2. サーバーが抽選結果を決定する。
3. ルーレットが抽選結果に対応するマスで停止する。
4. ティーポットの反応を楽しむ。

| 結果 | マス数 | HTTPステータス | ティーポットの反応 |
| --- | ---: | --- | --- |
| 🫖 紅茶 | 4 | `200 OK` | 紅茶なら大歓迎！ |
| ☕ コーヒー豆 | 7 | `418 I'm a teapot` | コーヒーは勘弁 |
| 🍵 緑茶 | 1 | `206 Partial Content` | 緑茶なら…まあいいだろう |

全12マスは同じ確率で抽選されます。緑茶は1マスだけのレア枠です。

## API

`POST /api/brew`

サーバーが抽選し、HTTPステータス、JSON、ティーポットの機嫌を表す `X-Teapot-Mood` ヘッダーを返します。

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
  "image": "/assets/teapot_coffee.webp"
}
```

緑茶の206は「渋々茶渋」のジョークです。本来の206は範囲リクエストへの部分応答ですが、このゲームでは完全なJSONを返すため、意図的にHTTPの本来の意味から外しています。

418は通信障害ではなく、ゲームの抽選結果です。HTTP/2・HTTP/3では理由句ではなく数値ステータスコードで確認してください。

## 技術スタック（予定）

- Next.js（App Router / Route Handlers）
- React / TypeScript
- Canvas / CSS Modules
- vinext
- Cloudflare Workers / Wrangler
- WebP画像

フロントエンドとAPIは同一オリジンで配信し、DBや認証は用いません。Cloudflare Workersの無料プランでの公開・運用を目指します。

## 開発状況

現在は企画・仕様の確定段階です。実装・公開は未完了です。

- [x] 企画・ゲーム仕様
- [x] API仕様・技術構成の決定
- [x] 結果画像3種類の準備
- [ ] 開発環境・APIの実装
- [ ] ルーレットUI・画像・通信処理の実装
- [ ] テストおよびCloudflare Workersでの公開

セットアップ・起動・デプロイ手順および公開URLは、実装・動作確認後に追記します。

詳細仕様は [my-documents（非公開の仕様管理リポジトリ）](https://github.com/OmVill0716/my-documents/tree/main/docs/projects/http-418-roulette) を参照してください。

## 参考

- [RFC 9110 §15.3.7 — 206 Partial Content](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.7)
- [RFC 2324 — Hyper Text Coffee Pot Control Protocol (HTCPCP/1.0)](https://www.rfc-editor.org/rfc/rfc2324)
- [Cloudflare Workers — Next.js](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)

---

I'm a teapot. Not a coffee pot.
