import { useState, useEffect } from "react";
import { db, auth, storage } from "../../firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  deleteDoc,
  updateDoc,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { resizeImage } from "../../resizeImage";
import OshiIcon from "../../components/OshiIcon";
import { Link } from "react-router";
import "./OshiPage.css";

function OshiPage() {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [oshis, setOshis] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [iconPath, setIconPath] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function uploadIcon(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!auth.currentUser) {
      alert("ログインしてください");
      return;
    }

    setUploading(true);

    try {
      const blob = await resizeImage(file, 256);
      const uid = auth.currentUser.uid;
      const path = `users/${uid}/oshis/${crypto.randomUUID()}.jpg`;

      await uploadBytes(ref(storage, path), blob);

      const url = await getDownloadURL(ref(storage, path));

      setIconUrl(url);
      setIconPath(path);
    } catch (error) {
      console.error(error);
      alert("画像のアップロードに失敗しました");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function getOshis() {
    if (!auth.currentUser) {
      return;
    }

    const q = query(
      collection(db, "oshis"),
      where("uid", "==", auth.currentUser.uid),
      orderBy("createdAt", "asc"),
    );

    const snapshot = await getDocs(q);

    setOshis(
      snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      })),
    );
  }
  useEffect(() => {
    getOshis();
  }, []);

  async function saveOshi() {
    if (name === "" || (icon === "" && iconUrl === "")) {
      alert("名前と、アイコンか画像を入力してください");
      return;
    }

    if (uploading) return;

    if (!auth.currentUser) {
      alert("ログインしてください");
      return;
    }

    // 保存が終わるまでボタンを押せなくする（連打で推しが 2 人できるのを防ぐ）
    setSaving(true);

    try {
      if (editingId !== "") {
        const oldOshi = oshis.find((oshi) => oshi.id === editingId);

        await updateDoc(doc(db, "oshis", editingId), {
          name: name,
          icon: icon,
          iconUrl: iconUrl,
          iconPath: iconPath,
        });

        if (oldOshi?.iconPath && oldOshi.iconPath !== iconPath) {
          await deleteObject(ref(storage, oldOshi.iconPath));
        }
      } else {
        await addDoc(collection(db, "oshis"), {
          uid: auth.currentUser.uid,
          name: name,
          icon: icon,
          iconUrl: iconUrl,
          iconPath: iconPath,
          createdAt: Date.now(),
        });
      }

      setName("");
      setIcon("");
      setEditingId("");
      setIconUrl("");
      setIconPath("");
      await getOshis();
    } catch (error) {
      console.error(error);
      alert("推しの保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  async function deleteOshi(oshi) {
    if (!confirm("この推しを削除しますか？")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "oshis", oshi.id));

      if (oshi.iconPath) {
        await deleteObject(ref(storage, oshi.iconPath));
      }

      await getOshis();
    } catch (error) {
      console.error(error);
      alert("推しの削除に失敗しました");
    }
  }

  function editOshi(oshi) {
    setName(oshi.name);
    setIcon(oshi.icon || "");
    setEditingId(oshi.id);
    setIconUrl(oshi.iconUrl || "");
    setIconPath(oshi.iconPath || "");
  }
  function cancelEdit() {
    setName("");
    setIcon("");
    setEditingId("");
    setIconUrl("");
    setIconPath("");
  }

  return (
    <div className="oshi-page">
      <h1>推しの登録・編集</h1>
      <Link to="/">カレンダーに戻る</Link>
      <div className="oshi-form">
        <label>
          名前
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label>
          アイコン
          <input value={icon} onChange={(e) => setIcon(e.target.value)} />
        </label>
        <label>
          画像
          <input
            type="file"
            accept="image/*"
            onChange={uploadIcon}
            disabled={uploading}
          />
        </label>

        {uploading && <p>アップロード中...</p>}

        {iconUrl !== "" && (
          <div className="oshi-image-preview">
            <img
              src={iconUrl}
              alt="アイコンのプレビュー"
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                objectFit: "cover",
              }}
            />

            <button
              type="button"
              onClick={() => {
                setIconUrl("");
                setIconPath("");
              }}
              disabled={uploading}
            >
              画像を外す
            </button>
          </div>
        )}

        <button onClick={saveOshi} disabled={saving || uploading}>
          {saving ? "保存中..." : editingId !== "" ? "保存" : "登録"}
        </button>

        {editingId !== "" && <button onClick={cancelEdit}>キャンセル</button>}
      </div>
      {oshis.length === 0 ? (
        <p>推しが登録されていません</p>
      ) : (
        oshis.map((oshi) => (
          <div key={oshi.id} className="oshi-row">
            <span className="oshi-icon">
              <OshiIcon oshi={oshi} />
            </span>
            <span className="oshi-name">{oshi.name}</span>
            <button onClick={() => editOshi(oshi)}>編集</button>
            <button className="oshi-delete" onClick={() => deleteOshi(oshi)}>
              削除
            </button>
          </div>
        ))
      )}
      <p>登録件数：{oshis.length}件</p>
    </div>
  );
}

export default OshiPage;
