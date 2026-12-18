# 写真（3 周目）

ファイル：`src/pages/event-detail/EventDetailPage.jsx`
ブランチ：`photos`

## 作るもの

- 予定の詳細で「写真を追加」を押して画像を選ぶと、その予定の写真として保存される
- その予定の写真が、タイルのように並んで出る。押すと新しいタブで大きく開く
- 写真を 1 枚ずつ削除できる
- 予定を削除すると、その予定の写真もいっしょに消える

使うデータ：

| コレクション | フィールド |
| --- | --- |
| `photos` | `uid`・`eventId`・`url`・`path`・`createdAt` |

それぞれの中身は [設計書](../design.md) の「データの形」にある。画像ファイルそのものは Firestore ではなく Firebase Storage に置く。置き場所の決まりも設計書の「画像ファイルの置き場所」にある。

Storage に置いた画像は、Firebase のコンソールの「Storage」で見られる。Firestore のコンソールと同じように、確かめるときに使う。

## 手順

### ステップ 1：「写真を追加」を置いて、アップロードする

ファイルの上の import に、次を足す。`storage` は Storage を使うための入口で、`resizeImage` は画像を縮めて JPEG にする関数（どちらもすでに用意してある）。

```jsx
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, auth, storage } from "../../firebase";
import { resizeImage } from "../../resizeImage";
```

「`uploading` という state を作る。最初は `false`」

「『写真を追加』の `<input type="file" accept="image/*">` を置く。画像が選ばれたら `addPhoto` を呼ぶ。`uploading` が `true` のあいだは押せないようにして、横に『アップロード中…』と出す」

「`addPhoto` という関数を作る。中身は、選ばれた画像を下のやり方でアップロードして、`photos` コレクションに `uid`（自分の UID）・`eventId`（URL の `id`）・`url`・`path`・`createdAt`（`Date.now()`）を足す。始める前に `uploading` を `true` に、終わったら `false` に戻す」

アップロードは次のように書ける。`file` は `e.target.files[0]`。

```jsx
const blob = await resizeImage(file, 1600);
const path = `users/${auth.currentUser.uid}/photos/${crypto.randomUUID()}.jpg`;
await uploadBytes(ref(storage, path), blob);
const url = await getDownloadURL(ref(storage, path));
```

- 最初に `resizeImage` で縮める。スマホの写真はそのままだと 5MB を超えて、アップロードが弾かれる
- `crypto.randomUUID()` は、ほかと重ならないランダムな文字を作る。同じ名前の写真を 2 回選んでも、上書きされないようにするため
- 終わったら `e.target.value = ""` で入力欄を空に戻す。戻さないと、同じ画像をもう一度選んだときに `onChange` が動かない

確かめ方：

- 画像を選ぶと「アップロード中…」が出て、消えたあと、コンソールの `photos` に 1 件増えれば OK
- Storage のコンソールの `users` → 自分の UID → `photos` に、画像が 1 つ増えていれば OK
- スマホで撮った大きい写真（5MB 以上）を選んでも、アップロードできれば OK
- 参考：レシピ「作る」

### ステップ 2：その予定の写真を並べて出す

「`photos` という state を作る。最初は空の配列」

「`getPhotos` という関数を作る。中身は、`photos` コレクションから `uid` が自分のもので、`eventId` が URL の `id` のものを、`createdAt` の古い順に取得して、`photos` を更新する」

「画面が表示されたときに、`getEvent` といっしょに `getPhotos` も呼ぶ。`addPhoto` で足したあとにも `getPhotos` を呼ぶ」

「写真を `<img src={photo.url}>` で並べる。1 枚ずつ `<a href={photo.url} target="_blank" rel="noreferrer">` で囲んで、押すと新しいタブで開くようにする。写真がないときは何も出さない」

- 最初はブラウザのコンソールにエラーが出る。エラーの中のリンクを開いて「インデックスを作成」を押し、数分待つ
- ステップ 1 で追加した写真が出れば OK。もう 1 枚追加すると、後ろに増えれば OK
- 写真を押すと、新しいタブで大きく出れば OK
- 別の予定の詳細を開くと、その予定の写真だけが出れば OK
- 参考：書き方の見本「自分のものだけ取ってくる」「一覧と出し分け」、レシピ「読む」

### ステップ 3：写真を 1 枚ずつ削除する

「それぞれの写真の下に『削除』ボタンを置く。押すと『この写真を削除しますか？』と確認を出し、OK なら Storage の画像と `photos` のドキュメントを両方消して、`getPhotos` で取り直す」

Storage の画像は、`path` を使って次のように消す。

```jsx
await deleteObject(ref(storage, photo.path));
```

- 確認でキャンセルすると、何も起きなければ OK
- OK を押すと、画面からも、コンソールの `photos` からも、Storage のコンソールからも消えていれば OK
- Storage の画像を消し忘れると、画面からは見えない画像が Storage に残り続ける。Storage のコンソールで必ず確かめる
- 参考：レシピ「消す」

### ステップ 4：予定を削除するときに、写真も消す

「`deleteEvent` の中で、予定を消す前に、`photos` の写真を 1 枚ずつ、Storage の画像と `photos` のドキュメントの両方とも消す」

ステップ 3 で書いた消し方を、`photos` の全部に対してやる。`for (const photo of photos) { ... }` で 1 枚ずつ回せる。

- 写真を 2 枚追加した予定を削除すると、コンソールの `photos` からも、Storage のコンソールからも、その 2 枚が消えていれば OK
- 写真のない予定も、今までどおり削除できれば OK

### ステップ 5：見た目を整える

「写真は 3 列のタイルで並べる。どの写真も正方形に切り取って出す（`aspect-ratio: 1` と `object-fit: cover`）。`<input type="file">` は隠して、『写真を追加』をボタンの見た目にする」

`<input type="file">` を `<label>` で囲んで、`<input>` を `display: none` にすると、`<label>` を押したときに画像を選ぶ画面が開く。`<label>` のほうをボタンの見た目にする。

CSS は `.event-detail` から書き始める（ほかのページに効かないように）。

- 縦長・横長の写真を混ぜても、タイルがそろって並べば OK
- 「写真を追加」がほかのボタンと同じ雰囲気になれば OK
- 参考：書き方の見本「CSS」
