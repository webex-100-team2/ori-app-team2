import { useEffect, useRef, useState } from "react";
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
  writeBatch,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { auth, db, storage } from "../../firebase";
import { resizeImage } from "../../resizeImage";
import { EVENT_TYPES, TICKET_STATUSES } from "../../eventTypes.js";
import OshiIcon from "../../components/OshiIcon";
import "./EventFormPage.css";

// 予定のアイコンに選べる絵文字
const ICON_EMOJIS = [
  "🎤", "🎵", "🎫", "🎂", "🎁", "💿", "📺", "📻",
  "📅", "⏰", "🛍️", "📚", "🎬", "🎮", "✈️", "🚄",
  "💖", "⭐", "✨", "🌸", "🎀", "👑", "🐰", "🐱",
];

// 年・月（1〜12）・日を "YYYY-MM-DD" にする。日が月末を超えたら次の月になる
const formatDate = (year, month, day) => {
  const d = new Date(year, month - 1, day);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// 選んだ日を、続いている日どうしでまとめる
// 例：1日・2日・5日 → 1日〜2日 と 5日
const groupDates = (dates) => {
  const ranges = [];
  for (const day of [...dates].sort()) {
    const last = ranges[ranges.length - 1];
    if (last) {
      const [y, m, d] = last.endDate.split("-").map(Number);
      if (formatDate(y, m, d + 1) === day) {
        last.endDate = day;
        continue;
      }
    }
    ranges.push({ date: day, endDate: day });
  }
  return ranges;
};

// 日付をタップしたり、なぞったりして選ぶカレンダー
function DatePicker({ selected, onChange }) {
  const today = new Date();
  const [shown, setShown] = useState({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
  });
  // なぞっている間は true（選ぶ）か false（外す）。なぞっていないときは null
  const painting = useRef(null);
  // ひとつ前の指やマウスの位置
  const lastPoint = useRef(null);

  const moveMonth = (step) => {
    const d = new Date(shown.year, shown.month - 1 + step, 1);
    setShown({ year: d.getFullYear(), month: d.getMonth() + 1 });
  };

  const setDay = (day, on) => {
    onChange((dates) => {
      if (dates.includes(day) === on) return dates;
      return on ? [...dates, day] : dates.filter((d) => d !== day);
    });
  };

  // その位置にある日付を返す
  const dayAt = (x, y) =>
    document.elementFromPoint(x, y)?.closest("[data-date]")?.dataset.date;

  const start = (e) => {
    const day = dayAt(e.clientX, e.clientY);
    if (!day || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    painting.current = !selected.includes(day);
    lastPoint.current = { x: e.clientX, y: e.clientY };
    setDay(day, painting.current);
  };

  const move = (e) => {
    if (painting.current === null) return;

    // 速くなぞっても日が抜けないように、前の位置との間も 8px ごとに調べる
    const from = lastPoint.current;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    for (let i = 1; i <= steps; i++) {
      const day = dayAt(from.x + (dx * i) / steps, from.y + (dy * i) / steps);
      if (day) setDay(day, painting.current);
    }
    lastPoint.current = { x: e.clientX, y: e.clientY };
  };

  const stop = () => {
    painting.current = null;
  };

  const blanks = new Date(shown.year, shown.month - 1, 1).getDay();
  const lastDate = new Date(shown.year, shown.month, 0).getDate();

  return (
    <div className="date-picker">
      <div className="date-picker-nav">
        <button type="button" onClick={() => moveMonth(-1)}>
          前の月
        </button>
        <strong>
          {shown.year}年{shown.month}月
        </strong>
        <button type="button" onClick={() => moveMonth(1)}>
          次の月
        </button>
      </div>

      <div
        className="date-picker-grid"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        {["日", "月", "火", "水", "木", "金", "土"].map((w) => (
          <span key={w}>{w}</span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: lastDate }, (_, i) => {
          const day = formatDate(shown.year, shown.month, i + 1);
          const on = selected.includes(day);
          return (
            <button
              key={day}
              type="button"
              data-date={day}
              aria-pressed={on}
              className={on ? "selected" : ""}
              // キーボードで押したとき（detail が 0）だけ。指やマウスは上で処理する
              onClick={(e) => e.detail === 0 && setDay(day, !on)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <p>{selected.length}日選択中（タップするか、なぞって選べます）</p>
    </div>
  );
}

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
  const [icon, setIcon] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [iconPath, setIconPath] = useState("");
  // 選んだばかりでまだアップロードしていない写真（保存するときにアップロードする）
  const [iconBlob, setIconBlob] = useState(null);
  const [oldIconPath, setOldIconPath] = useState("");
  const [resizing, setResizing] = useState(false);
  // 「日を選ぶ」（飛び飛びの日をまとめて登録する）
  const [isPickMode, setIsPickMode] = useState(false);
  const [pickedDates, setPickedDates] = useState([]);

  // 絵文字を選ぶ（"" は「なし」）。写真は外す
  const selectEmoji = (emoji) => {
    setIcon(emoji);
    setIconUrl("");
    setIconPath("");
    setIconBlob(null);
  };

  const selectPhoto = async (e) => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;

    setResizing(true);

    try {
      const blob = await resizeImage(file, 256);
      setIcon("");
      setIconPath("");
      setIconBlob(blob);
      setIconUrl(URL.createObjectURL(blob));
    } catch (error) {
      console.error(error);
      alert("この画像は使えませんでした");
    } finally {
      setResizing(false);
      input.value = "";
    }
  };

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
        setIcon(data.icon || "");
        setIconUrl(data.iconUrl || "");
        setIconPath(data.iconPath || "");
        setOldIconPath(data.iconPath || "");
      }
    };

    fetchEvent();
  }, [id]);

  const saveEvent = async (e) => {
    e.preventDefault();

    if (!title || (isPickMode ? pickedDates.length === 0 : !date)) {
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
      const uploadIcon = async () => {
        if (!iconBlob) return { iconUrl, iconPath };

        const uid = auth.currentUser.uid;
        const path = `users/${uid}/events/${crypto.randomUUID()}.jpg`;
        await uploadBytes(ref(storage, path), iconBlob);
        const url = await getDownloadURL(ref(storage, path));
        return { iconUrl: url, iconPath: path };
      };

      if (isPickMode) {
        // 続いている日ごとに 1 件ずつ作る。まとめて保存するので、途中までにはならない
        const batch = writeBatch(db);

        for (const range of groupDates(pickedDates)) {
          batch.set(doc(collection(db, "events")), {
            uid: auth.currentUser ? auth.currentUser.uid : "",
            title,
            ...range,
            time,
            place,
            type,
            ticket,
            memo,
            oshiId,
            icon,
            ...(await uploadIcon()),
            createdAt: Date.now(),
          });
        }

        await batch.commit();
        navigate("/");
        return;
      }

      const uploaded = await uploadIcon();
      const newIconUrl = uploaded.iconUrl;
      const newIconPath = uploaded.iconPath;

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
          icon,
          iconUrl: newIconUrl,
          iconPath: newIconPath,
        });

        // 使わなくなった写真を消す。失敗しても予定の保存はできているので止めない
        if (oldIconPath && oldIconPath !== newIconPath) {
          await deleteObject(ref(storage, oldIconPath)).catch(console.error);
        }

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
          icon,
          iconUrl: newIconUrl,
          iconPath: newIconPath,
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
              className={!isMultiDay && !isPickMode ? "selected" : ""}
              onClick={() => {
                setIsPickMode(false);
                setIsMultiDay(false);
                setEndDate("");
              }}
            >
              1日のみ
            </button>

            <button
              type="button"
              className={isMultiDay ? "selected" : ""}
              onClick={() => {
                setIsPickMode(false);
                setIsMultiDay(true);
              }}
            >
              複数日
            </button>

            {!id && (
              <button
                type="button"
                className={isPickMode ? "selected" : ""}
                onClick={() => {
                  setIsPickMode(true);
                  setIsMultiDay(false);
                  setEndDate("");
                }}
              >
                日を選ぶ
              </button>
            )}
          </div>

          {isPickMode ? (
            <DatePicker selected={pickedDates} onChange={setPickedDates} />
          ) : (
            <>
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
          <label>アイコン</label>
          <div className="icon-options">
            <button
              type="button"
              className={icon === "" && iconUrl === "" ? "selected" : ""}
              onClick={() => selectEmoji("")}
            >
              なし
            </button>

            {ICON_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={icon === emoji ? "selected" : ""}
                onClick={() => selectEmoji(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>

          <label className="icon-photo-label">
            写真から選ぶ
            <input type="file" accept="image/*" onChange={selectPhoto} />
          </label>

          {iconUrl !== "" && (
            <img
              className="icon-preview"
              src={iconUrl}
              alt="アイコンのプレビュー"
            />
          )}

          <p>「なし」のときは、推しのアイコンが出ます</p>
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
          <button type="submit" disabled={saving || resizing}>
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
