# Ginga Network System

> WWW（World Wide Web）の設計思想を空間ネットワークに拡張したプロトコル構想。
> HTML が文書とハイパーリンクで情報空間を作るように、Ginga は AFXL（空間データ）
> と **Border** によって、異なるサーバーが管理する3D空間同士を
> シームレスに繋げることを目指す。

```
ginga://space.example.com/area.afxl
```

このアドレス1つで、どのサイトの、どの空間にアクセスするかが決まる。
異なる管理者が運営する Area 同士でも、Border が検証・接続を行うことで、
利用者からは一続きの空間として体験できる。


## 何ができるか（このリポジトリで動くもの）

`ginga-servers/` に、**2つの独立したサーバー**（`space-a.ginga` /
`space-b.ginga`）を実際に別プロセス・別ポートで起動し、サーバー間の
本物の HTTP 通信で Border（隣接サイトの整合性）検証を行うプロトタイプが
入っている。

- サーバーAが実際に `http://localhost:4002/afxl` へリクエストを送り、
  返ってきた空間データ(bounds)を使って重複干渉チェックを行う
- 検証結果は TTL 付きでキャッシュされ、期限切れ後に自動で再検証される
- 片方のサーバーを落とすと、もう片方の Border 検証が実際に失敗する
  （シミュレーションではなく本物のネットワーク障害挙動）
- ブラウザ上では Three.js 製のクライアントが両サーバーへ `fetch()` し、
  境界を越えると Address 表示がリアルタイムで切り替わる

```
cd ginga-servers
node server-b.js   # ターミナル1
node server-a.js   # ターミナル2
# ブラウザで http://localhost:4001 を開く
```

詳しい手順は [`ginga-servers/README.md`](./ginga-servers/README.md) を参照。


## 仕様書

設計の全体像・用語定義・確定した設計判断とその理由は
[`docs/SPEC.txt`](./docs/SPEC.txt) にまとめている。

現時点で確定している主な設計判断：

| 項目 | 決定 |
|---|---|
| AFXL のデータモデル | グラフ型（隣接関係を主役に） |
| AFXL の記述フォーマット | JSON |
| CSS 相当機能 | AFSL として独立要素に分離 |
| Border の検証方式 | AABB 重複干渉チェック（近接許容） |
| Border の検証タイミング | 静的検証＋キャッシュ＋TTL |
| Object / Player の同期 | 権威サーバーモデル（Player は要素単位でサーバー補正） |
| Script の実行 | クライアント側サンドボックス実行 |


## 現在のステータス

まだ Concept / Design Draft 段階。個人の設計検討から始まったプロジェクトで、
Issue・PR・フォークは歓迎。特に以下は未確定で議論を募集中：

- AFSL（スタイル層）のカスケード規則
- Border の近接許容距離の具体的な数値
- 非直方体（矩形以外）の Area 形状への対応


## ライセンス

[MIT License](./LICENSE) — 仕様・実装ともに自由に使ってよい。
「Ginga という名前」より「AFXL という形式が広まること」を優先しています。
