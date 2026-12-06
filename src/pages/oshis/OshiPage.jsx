import { useState, useEffect } from "react";
import { db, auth } from "../../firebase";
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
import "./OshiPage.css";

function OshiPage() {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [oshis, setOshis] = useState([]);
  const [editingId, setEditingId] = useState("");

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
    if (name === "" || icon === "") {
      alert("名前とアイコンを入力してください");
      return;
    }

    if (!auth.currentUser) {
      alert("ログインしてください");
      return;
    }

    if (editingId !== "") {
      await updateDoc(doc(db, "oshis", editingId), {
        name: name,
        icon: icon,
      });
    } else {
      await addDoc(collection(db, "oshis"), {
        uid: auth.currentUser.uid,
        name: name,
        icon: icon,
        createdAt: Date.now(),
      });
    }

    setName("");
    setIcon("");
    setEditingId("");

    await getOshis();
  }

  async function deleteOshi(id) {
    if (!confirm("この推しを削除しますか？")) {
      return;
    }

    await deleteDoc(doc(db, "oshis", id));

    await getOshis();
  }

  function editOshi(oshi) {
    setName(oshi.name);
    setIcon(oshi.icon);
    setEditingId(oshi.id);
  }

  function cancelEdit() {
    setName("");
    setIcon("");
    setEditingId("");
  }

  return (
    <div className="oshi-page">
      <h1>推しの登録・編集</h1>
      <a href="/">カレンダーに戻る</a>
      <div className="oshi-form">
        <label>
          名前
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label>
          アイコン
          <input value={icon} onChange={(e) => setIcon(e.target.value)} />
        </label>

        <button onClick={saveOshi}>{editingId !== "" ? "保存" : "登録"}</button>

        {editingId !== "" && <button onClick={cancelEdit}>キャンセル</button>}
      </div>
      {oshis.length === 0 ? (
        <p>推しが登録されていません</p>
      ) : (
        oshis.map((oshi) => (
          <div key={oshi.id} className="oshi-row">
            <span className="oshi-icon">{oshi.icon}</span>
            <span className="oshi-name">{oshi.name}</span>
            <button onClick={() => editOshi(oshi)}>編集</button>
            <button className="oshi-delete" onClick={() => deleteOshi(oshi.id)}>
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
