import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { doc, getDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { getTypeColor } from "../../eventTypes";
import "./EventDetailPage.css";

function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [oshi, setOshi] = useState(null);
  async function getEvent() {
    setOshi(null);

    const snapshot = await getDoc(doc(db, "events", id));

    if (snapshot.exists()) {
      const eventData = snapshot.data();
      setEvent(eventData);

      if (eventData.oshiId) {
        const oshiSnapshot = await getDoc(doc(db, "oshis", eventData.oshiId));

        if (oshiSnapshot.exists()) {
          setOshi(oshiSnapshot.data());
        }
      }
    }
  }

  useEffect(() => {
    getEvent();
  }, [id]);

  if (event === null) {
    return <div>読み込み中...</div>;
  }

  const [year, month, day] = event.date.split("-");
  const formattedDate = `${year}年${Number(month)}月${Number(day)}日`;
  async function deleteEvent() {
    const confirmed = window.confirm("この予定を削除しますか？");
    if (confirmed) {
      await deleteDoc(doc(db, "events", id));
      navigate("/");
    }
  }

  return (
    <div className="event-detail">
      {oshi !== null && (
        <div>
          {oshi.icon} {oshi.name}
        </div>
      )}

      <h1>{event.title}</h1>

      <p>
        {formattedDate} {event.time}
      </p>

      {event.type && (
        <span
          style={{
            border: "1px solid",
            borderColor: getTypeColor(event.type),
            padding: "4px 8px",
            borderRadius: "4px",
          }}
        >
          {event.type}
        </span>
      )}

      {event.place && (
        <div>
          <p className="event-detail-label">場所</p>
          <p>{event.place}</p>
        </div>
      )}

      {event.ticket && (
        <div>
          <p className="event-detail-label">チケット</p>
          <p>{event.ticket}</p>
        </div>
      )}

      {event.memo && (
        <div>
          <p className="event-detail-label">メモ</p>
          <p>{event.memo}</p>
        </div>
      )}

      <div className="event-actions">
        <button onClick={() => navigate(`/events/${id}/edit`)}>編集</button>
        <button className="delete-button" onClick={deleteEvent}>
          削除
        </button>
      </div>

      <p>
        <Link to="/">カレンダーに戻る</Link>
      </p>
    </div>
  );
}

export default EventDetailPage;
