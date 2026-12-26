# paypals-of-japan

<img src="public/logo.svg" width="220" alt="paypals-of-japan logo: a horned, grinning boss in a black fedora on a red circle">

An open, bilingual field guide to the founders who left Japanese technology companies and started companies of their own. The site follows the people, the companies they founded, and the family trees that connect them.

**Live site:** <https://kanywst.github.io/paypals-of-japan/> · **日本語:** <https://kanywst.github.io/paypals-of-japan/ja/>

The project is an independent dataset, not a complete census. Entries are included when a source supports both the person's prior employment and their role in founding a company. See [Sources and method](https://kanywst.github.io/paypals-of-japan/about/) for the inclusion rules and evidence standards.

## Browse

- **Families** — compare founder counts and browse companies founded by alumni.
- **Family tree** — follow companies that became a new source of founders.
- **Timeline** — compare founding dates across families.
- **People** — search and filter founders by family and company outcome.
- **Sources and method** — read the research criteria and correction policy.

Every person page links to its sources and quotes the line that supports the prior-employer claim. “Mafia” refers to the alumni-network analogy popularized by the PayPal Mafia; the site is about entrepreneurs.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

The static site is built with Astro. Run the same checks used by CI before sending a change:

```sh
npm test
npm run validate
npm run check
npm run build
```

For browser checks, start the preview server in one terminal and run E2E in another:

```sh
npm run preview -- --port 4323
npm run e2e
```

The preview serves the generated site below `/paypals-of-japan/`, which is the base path used by the E2E script.

## Data and assets

- `src/data/families.json` — family names, founding dates, and sources.
- `src/data/members.json` — people, prior employers, founded companies, and person-level sources.
- `src/data/families-meta.json` — family display labels, chart codes, and colors.
- `public/logo.svg` — site logo; `public/favicon.svg` is the simplified version for small sizes, and `public/apple-touch-icon.png` is the home-screen icon.
- `src/data/logos.json` — logo manifest; image files live in `public/logos/`.
- `src/lib/data.ts` — typed data helpers and derived family, timeline, and lineage structures.
- `src/i18n.ts` — shared English and Japanese labels and routes.

Run `npm run validate` after changing data or logos. It checks required fields, identifiers, references, sources, dates, statuses, and logo files.

## Contributing

Corrections and additions are welcome. Open an [issue](https://github.com/kanywst/paypals-of-japan/issues/new) with the relevant source link, or submit a pull request. For a new person, include evidence for both prior employment and founding or co-founding; official company pages and filings are preferred. Keep the English and Japanese names in sync, preserve existing IDs when correcting names, and add or update tests when changing data helpers or interactions.

## License

Code is available under the [MIT License](LICENSE). Company logos belong to their respective owners and are used to identify the companies.

---

## paypals-of-japan（日本語）

日本のテック企業を出て、自分の会社を創業した人たちをたどる、オープンな日英バイリンガルのデータガイドです。人物、創業した会社、会社同士のつながりを掲載しています。

**サイト:** <https://kanywst.github.io/paypals-of-japan/ja/> · **English:** <https://kanywst.github.io/paypals-of-japan/>

網羅的な名簿ではありません。前職と創業の両方を根拠ページで確認できた人を掲載しています。掲載条件と根拠の基準は[出典と調べ方](https://kanywst.github.io/paypals-of-japan/ja/about/)を参照してください。各人物ページには出典と、前職を裏付ける箇所の引用を載せています。

### 開発

Node.js 24 と npm を使います。

```sh
npm ci
npm run dev
```

データやロゴを変更したら `npm run validate` を実行してください。送信前には `npm test`、`npm run validate`、`npm run check`、`npm run build`、E2E を確認します。

### 変更の提案

訂正・追加は、根拠ページのリンクを添えて[issue](https://github.com/kanywst/paypals-of-japan/issues/new)を立てるか、プルリクエストを送ってください。人物の追加には前職と創業・共同創業の両方の根拠が必要です。公式サイトや届出書類を優先し、英語名と日本語名をそろえ、名前を直す場合も既存 ID は維持してください。

### ライセンス

コードは[MIT License](LICENSE)です。会社ロゴの権利は各社にあり、会社を識別する目的で掲載しています。

### 定期調査と監査

GitHub Actions の Source review は毎週月曜の日本時間 6 時 23 分に実行されます。手動でも起動できます。
出典の取得結果と、空白や表記を正規化した引用の一致状況を調べます。取得できない URL があるとジョブが失敗します。
取得制限やページの変更でも不一致になるため、変更は原文と照らし合わせて判断してください。
EDINET_API_KEY が設定されている場合は直近 8 日分の有価証券報告書から追加候補を抽出し、概要欄に表示します。
公開データへの反映は出典を確認した後に行います。

- `node scripts/audit-sources.mjs` で出典別の結果を `.cache/sources.json`、人物別の結果を `.cache/careers.json` に出力します。
- `node --import tsx scripts/audit-logos.mjs` でロゴ一覧と未登録 ID を `.cache/` に出力します。
- プレビューを起動して `node scripts/audit-ui.mjs` を実行すると、日英の画面と計測結果を `.cache/screens/` に保存します。既定の URL は `http://localhost:4323/paypals-of-japan` です。必要に応じて環境変数 B で指定できます。
- 比較ページから全件の CSV と JSON をダウンロードできます。社数は英語名から生成した会社 ID ごとに計算します。
