# 祐徳稲荷神社の重複照合・統合案

調査日時: 2026-12-03 20:18–20:24 JST。対象ブランチ: `fix/public-beta-p0-20261126`。**読み取り調査と提案のみであり、DB更新・リダイレクト設定・統合は実行していない。** 以下の公開APIの結果は調査時点のもので、実行前に再取得する。

## 接続先とアクセス

- 調査時はアプリに設定された公開読み取り用の接続先を使用した。接続先識別子や認証情報はこの文書に記載しない。
- ローカル環境変数による上書きは調査時点で確認されなかった。デプロイ環境の設定は未確認であり、稼働中の別環境まで同一とは断定できない。
- 設定されているプロキシの公開REST APIは HTTP 200 を返した。管理画面への認証済みアクセスや管理権限は確認できなかった。

## 公開REST APIによる照合

匿名キーで `shrines?name=like.*祐徳*&select=*` を照会し、公開レコード4件、全件 `is_published=true` を確認した。名前フィルタおよび匿名権限に見える範囲に限るため、非公開レコード、別表記の候補、DB全体の重複数は保証しない。URLはアプリのルート実装から構成した相対パスであり、デプロイ済みURL自体の到達性は未確認。`official_url` は外部サイトであり、アプリ内URLではない。

| ID | 名前 | 住所 | DB座標 latitude, longitude | slug / アプリ内詳細パス | DB official_url | 公開出典 |
|---|---|---|---|---|---|---|
| `fb7a2582-7256-461f-8b05-8920a2c2949e` | 祐徳稲荷神社 | 佐賀県鹿島市古枝乙1855 | 33.0681, 130.1004 | `yutoku-inari-jinja` / `/shrines/yutoku-inari-jinja` | `https://www.yutoku.jp/` | `shrine_sources` に「祐徳稲荷神社 公式サイト」2件、同一URL、field `history`、2026-09-07確認 |
| `b17e2d20-7ee4-4f20-b972-c42b00f5408d` | 祐徳稲荷神社 | 佐賀県鹿島市 | 33.1, 130.4 | `saga-yutoku-inari-jinja-saga` / `/shrines/saga-yutoku-inari-jinja-saga` | null | 公開APIで0件 |
| `a84b70d8-46af-401b-a09b-d5e1f92b33b0` | 祐徳稲荷神社 | 佐賀県鹿島市 | 33.1, 130.4 | `saga-yutoku-inari-jinja` / `/shrines/saga-yutoku-inari-jinja` | null | 公開APIで0件 |
| `deaeae0a-ba3d-4457-ba5d-cf130f122631` | 祐徳稲荷神社 | 鹿島市 | 33.074, 130.108 | `yutoku-inari-shrine-251682` / `/shrines/yutoku-inari-shrine-251682` | null | 公開APIで0件 |

アプリのもう一つの詳細URL形式は `/shrines/detail?slug=<slug>`。スキーマ上の出典は単一の `source` カラムではなく、`shrine_sources` と `sources` の関係で取得した。公開出典0件は、権限により見えない出典が存在しないことの証明ではない。

**DB値と画面表示の違い:** 調査時の作業ツリーの `src/lib/data.ts:162–179` は `fb7a...` かつ `yutoku-inari-jinja` に限り、表示座標を 33.07361, 130.10833、公式URLを `https://www.yutokusan.jp/` に上書きし、複数の出典・アクセス情報等を設定している。上の表はAPIが返したDB値であり、この上書きを反映していない。正しい住所・座標・公式URLと出典を管理者が一次資料で再検証し、DB値と表示値の不一致を別途解消する必要がある。

### 御祭神

`shrine_deities` と `deities` の公開結合を照会（HTTP 200）。

| 神社ID | 公開されている御祭神（role、display_order） |
|---|---|
| `fb7a2582-7256-461f-8b05-8920a2c2949e` | 宇迦之御魂神（principal、0）、大宮売大神（co_enshrined、1）、猿田彦大神（co_enshrined、2） |
| `b17e2d20-7ee4-4f20-b972-c42b00f5408d` | 宇迦之御魂神（principal、0） |
| `a84b70d8-46af-401b-a09b-d5e1f92b33b0` | 宇迦之御魂神（principal、0） |
| `deaeae0a-ba3d-4457-ba5d-cf130f122631` | 宇迦之御魂神（principal、0） |

### 参照・関連データ

- `favorites` と `visits` に4 IDを指定して匿名照会したところ、両方 HTTP 401、PostgreSQL `42501 permission denied for table`。**参照の有無・件数はいずれも不明**であり、0件とは扱わない。リポジトリの初期マイグレーションは両テーブルのユーザー単位RLSを定義している。管理権限で全ユーザー分を確認する必要がある。
- 公開APIで `shrine_lineages` は各IDにつき2件（稲荷信仰、稲荷系）、`shrine_benefits` は統合先候補に5件、各統合元候補に2件。各統合元の御利益名「五穀豊穣」「商売繁盛」は統合先候補にもあるが、説明文は異なる。削除前に比較し、説明の採否を決める。
- `shrine_figures`、`shrine_images`、`shrine_user_contributions`、`shrine_photos`、`digital_goshuin_settings` は匿名照会で対象IDへの可視行0件。非公開行や管理者だけに見える行の有無は未確認。`digital_goshuin` は HTTP 401・`42501` で参照の有無は不明。
- 初期スキーマでは `shrine_figures`、`shrine_lineages`、`shrine_benefits`、`shrine_sources`、`shrine_images`、`favorites`、`digital_goshuin_settings` は神社削除時に関連行がカスケード削除され得る。`shrine_user_contributions` も別マイグレーションでカスケード削除。`visits` と `digital_goshuin` は明示的な参照変更が必要。`shrine_photos` はアプリと公開APIでテーブル・`shrine_id` を確認したが、リポジトリ内にテーブル定義を確認できず、実DBの制約は未確認。実DBの外部キーをカタログから網羅的に確認する。

## 統合案（未実行）

### 対象の選定

統合先候補は **`fb7a2582-7256-461f-8b05-8920a2c2949e` / `yutoku-inari-jinja`**。読み、詳細住所、由緒・アクセス・駐車場、公式URL、公開出典と3柱の祭神があり、4件中最も情報が充実している。既存アプリの表示補正もこのIDとslugを前提とする。ただし座標・公式URL等のDB値が表示補正と異なり、正確性を改めて確認する。

統合先候補の情報の充実度は、各統合元が同一施設かどうかを証明しない。基準位置 33.073, 130.108 と各DB座標の概算距離に基づく個別判断は次のとおり。

| 候補 | 個別判断 | 次の確認 |
|---|---|---|
| `b17e2d20-7ee4-4f20-b972-c42b00f5408d` | 33.1, 130.4 は基準位置から約27 km。同一施設とは判定できず、統合保留 | 座標の由来、住所、元資料と施設の同一性を個別確認 |
| `a84b70d8-46af-401b-a09b-d5e1f92b33b0` | 33.1, 130.4 は基準位置から約27 km。同一施設とは判定できず、統合保留 | 上記と独立に確認。もう一方が同一と判定されても自動的に統合しない |
| `deaeae0a-ba3d-4457-ba5d-cf130f122631` | 33.074, 130.108 は基準位置から約0.1 km。同一施設の有力候補だが座標のみでは確定できず、統合保留 | 元資料・名称・住所・施設の同一性を確認して個別承認 |

上記の距離は概算。4件以外の別表記・非公開候補も管理権限で再調査する。承認された候補だけを以後の統合対象に含める。

### 事前調査と準備

1. 接続先・実DBスキーマ、全候補の全カラム、非公開出典、祭神、関連テーブルと全ユーザー参照を管理者権限で再照合する。`pg_constraint` 等で `public.shrines` 参照の外部キーを列挙し、外部キーがない論理参照もアプリ・実DBから探す。実DBとリポジトリの差、トリガー、重複制約、RLSを確認する。
2. DBバックアップの取得と復元テストを行い、対象4神社および影響を受けるすべての関連行の**変更前スナップショット**を安全に保存する。個人情報は権限を絞り、ユーザーID等を公開資料やログに出さない。お気に入りの重複解消前の各 `(user_id, shrine_id, created_at)`、訪問・写真・御朱印等の元ID対応、統合先既存行・旧slug・出典・変更後追加行の識別情報も保持する。
3. 更新停止またはアプリの保守モードで並行書込みを停止し、最新状態を再確認する。旧クライアントから旧IDが再送されるリスクにも対処する。管理者の承認・バックアップ・URL対応の準備が揃うまで統合元を削除しない。

### 管理権限での参照件数確認（読み取り専用）

RLSを適切に越えて全行を参照できる管理者が接続先と権限を確認し、次を実行する。結果は神社ごとの集計件数のみで、利用者IDを出力しない。未実行。実DBの参照テーブルをカタログとアプリで別途網羅し、下記以外も件数確認する。

```sql
WITH candidates(id) AS (VALUES
  ('fb7a2582-7256-461f-8b05-8920a2c2949e'::uuid),
  ('b17e2d20-7ee4-4f20-b972-c42b00f5408d'::uuid),
  ('a84b70d8-46af-401b-a09b-d5e1f92b33b0'::uuid),
  ('deaeae0a-ba3d-4457-ba5d-cf130f122631'::uuid)
)
SELECT c.id,
  (SELECT count(*) FROM public.favorites f WHERE f.shrine_id = c.id) AS favorites,
  (SELECT count(*) FROM public.visits v WHERE v.shrine_id = c.id) AS visits,
  (SELECT count(*) FROM public.digital_goshuin g WHERE g.shrine_id = c.id) AS digital_goshuin
FROM candidates c;
```

お気に入りの衝突は、承認された統合元のみに絞った次の集計で確認する。利用者IDそのものは返さない。

```sql
SELECT count(*) AS overlapping_users
FROM (
  SELECT f.user_id
  FROM public.favorites f
  WHERE f.shrine_id = ANY(ARRAY[
    'fb7a2582-7256-461f-8b05-8920a2c2949e'::uuid
    /* 承認された統合元IDだけを追加 */
  ])
  GROUP BY f.user_id
  HAVING count(*) > 1
) overlaps;
```

### 必要なSQL操作の設計

以下は**操作の仕様**であり、未確認の実DB制約や競合方針を埋めた実行用SQLではない。特権接続で検証環境にてマイグレーションSQLを作成・テストし、書込み停止中の単一トランザクションで実施する。対象IDを上記の確定リストに限定し、行数・参照整合性に不一致があれば `ROLLBACK` する。

- `shrine_deities`: 統合元の `(deity_id, role, display_order)` を統合先に `INSERT ... SELECT` し、主キー `(shrine_id,deity_id)` の重複を事前比較。role・順序が異なる場合は機械的に上書きせず承認された値を採用する。現時点の公開データでは統合元の宇迦之御魂神は統合先にも同じrole・順序で存在する。移行と検証後、統合元の関係行を整理する。
- `favorites`: 同一ユーザーが複数候補をお気に入りにしている場合、主キー `(user_id, shrine_id)` に衝突する。統合元・統合先のユーザー別行を集約して統合先に `INSERT ... ON CONFLICT ...` し、たとえば最も古い `created_at` を残す方針を承認後に適用する。成功後に統合元行を `DELETE` する。事前の元行スナップショットはロールバックに必須。
- `visits`: 対象統合元の `shrine_id` を統合先IDに `UPDATE` し、訪問ID・日時・メモ・写真などを保持する。訪問行自体を削除・統合しない。`digital_goshuin` にも独立した `shrine_id` があるため、対応する参照を変更し、`visit_id` の参照先と神社IDが矛盾しないことを確認する。`visit_photos` は `visit_id` を参照するため、訪問ID維持を確認する。
- `shrine_lineages`、`shrine_benefits`、`shrine_sources`、`shrine_figures` は複合キーに注意して `INSERT ... SELECT` で欠落関係を移し、説明や出典が競合する場合は人手で内容を比較して決める。`shrine_images`、`shrine_user_contributions`、`shrine_photos` などのIDを持つ関連行は実DBの制約確認後に `shrine_id` を変更してIDと内容を維持する。`digital_goshuin_settings` は1神社1行のため競合時に設定を確認して採否を決める。他にも実DBで発見した全参照を処理する。
- 神社本体の各フィールドと出典を比較し、正確な値のみ統合先に補完する。2つの同一URL出典行については参照先・情報差分を確認するまで削除しない。座標と公式URLのDB値とアプリ側上書きは必ず整合させる。
- 移行完了後に統合元を非公開化し、全参照・制約・書込み経路と旧URLを検証する。削除を行うなら、全参照移行と別名・ロールバックの検証後に別途承認を得る。既存 `20260907163000_cleanup_duplicate_seed_data.sql` のような単純削除を再利用すると関連行の消失や外部キー違反の恐れがある。

### 既存URLと端末内データの維持

- 承認された統合元の旧slug（候補: `saga-yutoku-inari-jinja-saga`、`saga-yutoku-inari-jinja`、`yutoku-inari-shrine-251682`）だけについて、`/shrines/<旧slug>` および `/shrines/detail?slug=<旧slug>` を、それぞれ正規 `/shrines/yutoku-inari-jinja` に恒久リダイレクト（308）する実装を先に導入・検証する。クエリ形式の条件は `slug` 値で厳密一致させ、他神社・他クエリを誤転送しない。必要な他クエリの扱いもテストする。現状の `getShrineBySlug` は公開済みのslug完全一致であり、削除・非公開化だけでは旧URLは解決できない。
- `/map?focus=<旧slug>` も既存共有リンクとなり得るため、旧slugを正規slugに変換して地図上の対象を選択できるようにする。検索・地図・お気に入り・参拝履歴・直接リンク、両詳細形式の遷移を検証する。
- `src/lib/favorites.ts` の `jinja-goen:favorites` と `src/components/ShrineExplorer.tsx` の `jinja-goen:recent` は端末内に神社IDを保存する。承認済み旧IDだけを統合先IDに置換し重複除去する互換処理を、ログイン時のサーバー同期より前に導入する。古い端末・旧バージョンのクライアントも含め、削除済みIDの再送やお気に入りの消失を防ぐ段階的移行を設計・検証する。

### 検証手順（検証環境で実施）

1. 個別承認された候補のみを対象に、移行前後の各参照件数、訪問ID・日時・メモ・写真・御朱印の対応を照合する。お気に入りが統合元と統合先の両方にあるテスト利用者で、承認された日時を持つ統合先1件になることを確認する。
2. 承認済み旧URLの両形式と地図URLを開き、正規神社に到達すること、未承認の旧URLと他神社が変換されないことを確認する。
3. 端末内のお気に入り・最近見た神社に旧IDと統合先IDを保存し、変換・重複除去・ログイン同期後も消失しないことを確認する。旧版クライアントからの書込みも確認する。
4. ロールバックをリハーサルし、各元レコード、参照、重複お気に入り、訪問IDと日時、旧URLの復元を照合する。実施結果と差分を記録し、承認前は本番に適用しない。

### ロールバック

1. 問題発生時は書込みを停止し、リダイレクトとID変換の切戻し順序を調整する。トランザクション未コミットなら `ROLLBACK`。
2. コミット後は保護済みスナップショット／検証済みバックアップを使い、元の神社レコード・公開状態と全関連行を復元する。訪問・写真・御朱印等は行IDごとの元 `shrine_id` に戻す。お気に入りは元のユーザー別複数行・日時を復元し、統合で新規作成した行や統合先の変更も元に戻す。統合先にもともと存在した行を誤削除しない。
3. 移行後の新規・変更データを失わないよう、復元前に差分を取得し、個々の変更と競合の扱いを決める。端末内のID置換は通常不可逆なので、必要なら復元用の対応情報を保存するか、端末データ復旧の制約を事前に明示・承認する。
4. 旧URL、参照整合性、件数・主要データ、認証ユーザーの履歴を確認し、アプリ／リダイレクトを以前の状態に戻してから書込みを再開する。スナップショットや作業ログの安全な保管・削除期限も管理する。
