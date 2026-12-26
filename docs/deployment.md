# 公開と動作検証

公開先は [HTTP 418ルーレット](https://http-418-roulette.sas-logarithm-delta.workers.dev/) です。Cloudflare Workers Freeを使用しています。

## 公開手順

対象アカウント、WorkersのプランとWorker名、公開するコミットを確認します。Voltaで固定したNode.jsとnpmを使い、公開候補をクリーンな作業ツリーからビルドします。

```sh
npm ci
npm run typecheck
npm run test:local
npx wrangler deploy --config dist/server/wrangler.json --dry-run
```

`npm run test:local` はビルドとローカルWorkerでの検証を行います。生成されたWorker設定 `dist/server/wrangler.json` と静的アセット `dist/client/` を使います。公開の承認後、同じ成果物を指定してデプロイします。

```sh
npx wrangler deploy --config dist/server/wrangler.json --strict
```

問題が起きた場合、検証済みの旧バージョンがあれば [Workerをロールバック](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) します。初回公開で旧バージョンがない場合は [workers.dev の公開ルート](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/#manage-access-to-workersdev) を無効にします。

## 初回公開の記録

| 項目 | 確認結果 |
| --- | --- |
| 公開日 | 2026-12-26（JST） |
| 公開したコミット | [`9474a41`](https://github.com/OmVill0716/http-418-roulette/commit/9474a4101c3fc957c2d027318d26a07a0e909c5f) |
| Workerバージョン | `3f63bd94-048f-4452-b94e-c4f1d1b4f934` |
| ローカル | Playwright 42件、Wranglerドライラン通過 |
| 公開環境 | Playwright 7件通過。PC・モバイルの画面操作と画像、12マスすべてのAPI応答を確認 |
| ブラウザの通信 | ChromiumのNetworkイベントで実際の200・206・418を確認。206のJSON本文を最後まで読み取れた |

公開後の確認は、`PLAYWRIGHT_BASE_URL` に公開URLを指定して実行できます。

```sh
PLAYWRIGHT_BASE_URL=https://http-418-roulette.sas-logarithm-delta.workers.dev \
  npm run test:e2e -- --project=api --project=e2e-desktop --project=e2e-mobile
```
