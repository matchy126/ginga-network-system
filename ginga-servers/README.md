# Ginga Network System — 2サーバー分離デモ

`space-a.ginga` と `space-b.ginga` を、実際に別プロセス・別ポートの
Node.js サーバーとして起動し、サーバー間で本物の HTTP 通信によって
Border（隣接サイトの整合性）検証を行うデモです。

前回のブラウザ単体版と違い、ここでは：

- サーバーAとサーバーBは完全に独立したプロセス（別ポート）
- Border 検証は、サーバーAが実際に `http://localhost:4002/afxl` へ
  HTTP リクエストを送り、返ってきた bounds を使って AABB 重複干渉
  チェックを行う、という**本物のサーバー間通信**
- 検証結果は TTL（15秒）付きでキャッシュされ、期限切れ後は自動的に
  再検証される（仕様書 6.4 の静的検証＋キャッシュ＋TTL方式）
- ブラウザのクライアントも、`fetch()` で実際に2つのサーバーへ
  リクエストして AFXL を取得している


## 動かし方

Node.js（v18以降、v22で動作確認済み）が必要です。追加パッケージの
インストールは不要です（組み込みの `http` モジュールと `fetch` のみ
使用）。

ターミナルを2つ開いて、それぞれで実行してください。

**ターミナル1（サイトB を先に起動）**
```
cd ginga-servers
node server-b.js
```

**ターミナル2（サイトA を起動）**
```
cd ginga-servers
node server-a.js
```

起動すると、それぞれのターミナルに以下のようなログが表示されます。

```
[space-a.ginga] Ginga Server 起動: http://localhost:4001  (AFXL: area.afxl)
[space-a.ginga] Border検証 -> space-b.ginga : VALID (114ms, 重複干渉なし（近接許容内）)
```

これは実際に A から B へ HTTP リクエストが飛んで、返ってきた bounds を
その場で計算した結果です。

ブラウザで以下を開いてください。

```
http://localhost:4001
```

WASD または矢印キーで移動し、`x=100` 付近の Border を越えると、左上の
Address 表示が `ginga://space-a.ginga/...` から `ginga://space-b.ginga/...`
に切り替わります。右上の「両サーバーへ Border 再検証を要求」ボタンを押すと、
その場で両サーバーに `?force=1` 付きリクエストが飛び、Event Log に実際の
レイテンシ（ms）付きで結果が表示されます。


## エンドポイント一覧

各サーバーは以下のエンドポイントを持ちます。

| エンドポイント | 内容 |
|---|---|
| `GET /afxl` | 自サイトの AFXL(JSON) を返す |
| `GET /border/status` | Border 検証結果を返す（TTL内はキャッシュを返す） |
| `GET /border/status?force=1` | 強制的に隣接サイトへ再検証を行う |
| `GET /`（サイトAのみ） | クライアント(HTML)を配信 |

動作確認用の curl 例：
```
curl http://localhost:4001/afxl
curl http://localhost:4001/border/status
curl "http://localhost:4002/border/status?force=1"
```


## ファイル構成

```
ginga-servers/
├── ginga-server.js       サーバー共通ロジック（Border検証・AFXL配信）
├── server-a.js           サイトA（space-a.ginga, port 4001）
├── server-b.js           サイトB（space-b.ginga, port 4002）
├── afxl/
│   ├── area.afxl.json    サイトAのAFXLデータ
│   └── area2.afxl.json   サイトBのAFXLデータ
├── public/
│   └── client.html       Three.js製クライアント（両サーバーへfetch）
└── README.md
```


## 前回版との違い（重要）

前回のブラウザ単体版は、2サイト分のデータが同一ファイル内の
JavaScript オブジェクトとして存在するだけで、実際のサーバー間通信は
発生していませんでした。

今回は：
- 2つの独立した Node.js プロセスが別ポートで起動している
- Border 検証は本当に HTTP 経由でサーバー間通信を行っている
- サーバーを片方だけ止めると、もう片方の Border 検証が
  「隣接サーバーへの接続失敗」として実際に失敗する（試してみてください）

という点で、仕様書の「異なるサーバーが管理するサイト」という設計を
文字通り再現しています。
