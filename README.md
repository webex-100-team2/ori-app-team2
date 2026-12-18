# 推し活カレンダー

推し活の予定を、カレンダーでまとめて管理できるアプリ。

ページ・データの形・各ページの中身は [設計書](docs/design.md) にまとめてある。

## 動かし方

```bash
npm install
npm run dev
```

## 担当

| ページ | 担当 | ファイル | 担当シート |
| --- | --- | --- | --- |
| ログイン | | `src/pages/login/` | [login.md](docs/tasks/login.md) |
| カレンダー | | `src/pages/home/` | [home.md](docs/tasks/home.md)・[home-oshi.md](docs/tasks/home-oshi.md) |
| 予定の登録・編集 | | `src/pages/event-form/` | [event-form.md](docs/tasks/event-form.md)・[event-form-oshi.md](docs/tasks/event-form-oshi.md) |
| 予定の詳細 | | `src/pages/event-detail/` | [event-detail.md](docs/tasks/event-detail.md)・[photos.md](docs/tasks/photos.md) |
| 推しの登録・編集 | （予定の詳細の担当） | `src/pages/oshis/` | [oshis.md](docs/tasks/oshis.md)・[oshi-icon.md](docs/tasks/oshi-icon.md) |
| 支出 | （予定の詳細の担当） | `src/pages/money/` | [money.md](docs/tasks/money.md) |

## AI に書いてもらうとき

ChatGPT などにコードを書いてもらうときは、会話の最初に次の 2 つを貼ってください。

1. レシピのサイトのトップにある「コピー」で取ったもの（前提の文と書き方の見本）
2. 自分の担当シート（`docs/tasks/` の中）

レシピのサイト：https://webex-product-recipes.asahi-gaia1530.workers.dev
