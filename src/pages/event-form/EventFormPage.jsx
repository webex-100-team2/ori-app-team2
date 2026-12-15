import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import { EVENT_TYPES, TICKET_STATUSES } from "../../eventTypes.js";
import OshiIcon from "../../components/OshiIcon";
import "./EventFormPage.css";

function EventFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [type, setType] = useState("ライブ・イベント");
  const [ticket, setTicket] = useState("");
  const [memo, setMemo] = useState("");
  const [oshiId, setOshiId] = useState("");
  const [oshis, setOshis] = useState([]);

  const getOshis = async () => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, "oshis"),
      where("uid", "==", auth.currentUser.uid),
      orderBy("createdAt", "asc"),
    );

    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setOshis(list);
  };

  useEffect(() => {
    getOshis();
  }, []);

  useEffect(() => {
    if (!id) return;

    const fetchEvent = async () => {
      const docRef = doc(db, "events", id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        setTitle(data.title || "");
        setDate(data.date || "");
        setTime(data.time || "");
        setPlace(data.place || "");
        setType(data.type || "ライブ・イベント");
        setTicket(data.ticket || "");
        setMemo(data.memo || "");
        setOshiId(data.oshiId || "");
      }
    };

    fetchEvent();
  }, [id]);

  const saveEvent = async (e) => {
    e.preventDefault();

    if (!title || !date) {
      alert("タイトルと日付を入力してください");
      return;
    }

    if (id) {
      const docRef = doc(db, "events", id);
      await updateDoc(docRef, {
        title,
        date,
        time,
        place,
        type,
        ticket,
        memo,
        oshiId,
      });
      navigate(`/events/${id}`);
    } else {
      await addDoc(collection(db, "events"), {
        uid: auth.currentUser ? auth.currentUser.uid : "",
        title,
        date,
        time,
        place,
        type,
        ticket,
        memo,
        oshiId,
        createdAt: Date.now(),
      });
      navigate("/");
    }
  };

  return (
    <div>
      <h1>{id ? "予定の編集" : "予定の登録"}</h1>
      <form className="event-form" onSubmit={saveEvent}>
        <div>
          <label>タイトル</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label>日付</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div>
          <label>時間</label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        <div>
          <label>場所</label>
          <input
            type="text"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
          />
        </div>

        <div>
          <label>メモ</label>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </div>

        <div>
          <label>種類</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {EVENT_TYPES.map((eventType) => (
              <option key={eventType.name} value={eventType.name}>
                {eventType.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>チケット</label>
          <select value={ticket} onChange={(e) => setTicket(e.target.value)}>
            <option value="">なし</option>
            {TICKET_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>推し</label>
          {oshis.length === 0 ? (
            <p className="oshi-empty">推しが登録されていません</p>
          ) : (
            <div className="oshi-buttons">
              <button
                type="button"
                className={
                  oshiId === "" ? "oshi-button selected" : "oshi-button"
                }
                onClick={() => setOshiId("")}
              >
                <span className="oshi-button-icon" />
                <span className="oshi-button-name">なし</span>
              </button>
              {oshis.map((oshi) => (
                <button
                  key={oshi.id}
                  type="button"
                  className={
                    oshiId === oshi.id ? "oshi-button selected" : "oshi-button"
                  }
                  onClick={() => setOshiId(oshi.id)}
                >
                  <span className="oshi-button-icon">
                    <OshiIcon oshi={oshi} />
                  </span>
                  <span className="oshi-button-name">{oshi.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="form-buttons">
          <button type="submit">保存</button>
          <button type="button" onClick={() => navigate(-1)}>キャンセル</button>
        </div>
      </form>
    </div>
  );
}

export default EventFormPage;
  