import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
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
  const [endDate, setEndDate] = useState("");
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [type, setType] = useState("ライブ・イベント");
  const [ticket, setTicket] = useState("");
  const [memo, setMemo] = useState("");
  const [oshis, setOshis] = useState([]);
  const [oshiId, setOshiId] = useState("");
  const [saving, setSaving] = useState(false);

  async function getOshis() {
    if (!auth.currentUser) return;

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

  useEffect(() => {
    if (!id) return;

    const fetchEvent = async () => {
      const docRef = doc(db, "events", id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        setTitle(data.title || "");
        setDate(data.date || "");
        setEndDate(data.endDate || "");
        setIsMultiDay(!!data.endDate && data.endDate !== data.date);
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

    if (isMultiDay && !endDate) {
      alert("終了日を入力してください");
      return;
    }

    if (isMultiDay && endDate <= date) {
      alert("終了日は開始日より後の日付にしてください");
      return;
    }

    // 保存が終わるまでボタンを押せなくする（連打で予定が 2 件できるのを防ぐ）
    setSaving(true);

    try {
      if (id) {
        const docRef = doc(db, "events", id);
        await updateDoc(docRef, {
          title,
          date,
          endDate: isMultiDay ? endDate : date,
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
          endDate: isMultiDay ? endDate : date,
          time,
          place,
          type,
          ticket,
          memo,
          oshiId: oshiId,
          createdAt: Date.now(),
        });
        navigate("/");
      }
    } catch (error) {
      console.error(error);
      alert("予定の保存に失敗しました");
      setSaving(false);
    }
  };

  return (
    <div className="event-form-page">
      <h1>˚₊✧ {id ? "予定の編集" : "予定の登録"} ✧₊˚</h1>
      <form className="event-form" onSubmit={saveEvent}>
        <div>
          <label>タイトル</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="event-date-field">
          <label>日程</label>

          <div>
            <button
              type="button"
              className={!isMultiDay ? "selected" : ""}
              onClick={() => {
                setIsMultiDay(false);
                setEndDate("");
              }}
            >
              1日のみ
            </button>

            <button
              type="button"
              className={isMultiDay ? "selected" : ""}
              onClick={() => setIsMultiDay(true)}
            >
              複数日
            </button>
          </div>

          <label>{isMultiDay ? "開始日" : "日付"}</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          {isMultiDay && (
            <>
              <label>終了日</label>
              <input
                type="date"
                value={endDate}
                min={date}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </>
          )}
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
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} />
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
            <p>推しが登録されていません</p>
          ) : (
            <div className="oshi-options">
              <button
                type="button"
                className={oshiId === "" ? "selected" : ""}
                onClick={() => setOshiId("")}
              >
                なし
              </button>

              {oshis.map((oshi) => (
                <button
                  key={oshi.id}
                  type="button"
                  className={oshiId === oshi.id ? "selected" : ""}
                  onClick={() => setOshiId(oshi.id)}
                >
                  <OshiIcon oshi={oshi} />
                  <span>{oshi.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="form-buttons">
          <button type="submit" disabled={saving}>
            {saving ? "保存中..." : "保存"}
          </button>
          <button type="button" onClick={() => navigate(-1)}>
            キャンセル
          </button>
        </div>
      </form>
    </div>
  );
}

export default EventFormPage;
