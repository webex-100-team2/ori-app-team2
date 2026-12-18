import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import {
  doc,
  getDoc,
  deleteDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db, auth, storage } from "../../firebase";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { resizeImage } from "../../resizeImage";
import { getTypeColor } from "../../eventTypes";
import OshiIcon from "../../components/OshiIcon";
import "./EventDetailPage.css";

function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [oshi, setOshi] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photos, setPhotos] = useState([]);

  async function deletePhoto(photo) {
    if (!window.confirm("この写真を削除しますか？")) {
      return;
    }

    try {
      await deleteObject(ref(storage, photo.path));
      await deleteDoc(doc(db, "photos", photo.id));
      await getPhotos();
    } catch (error) {
      console.error(error);
      alert("写真の削除に失敗しました");
    }
  }

  async function getPhotos() {
    const q = query(
      collection(db, "photos"),
      where("uid", "==", auth.currentUser.uid),
      where("eventId", "==", id),
      orderBy("createdAt", "asc"),
    );

    const snapshot = await getDocs(q);

    setPhotos(
      snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      })),
    );
  }

  async function addPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);

    try {
      const blob = await resizeImage(file, 1600);
      const uid = auth.currentUser.uid;
      const path = `users/${uid}/photos/${crypto.randomUUID()}.jpg`;

      await uploadBytes(ref(storage, path), blob);
      const url = await getDownloadURL(ref(storage, path));

      await addDoc(collection(db, "photos"), {
        uid: uid,
        eventId: id,
        url: url,
        path: path,
        createdAt: Date.now(),
      });
      await getPhotos();
    } catch (error) {
      console.error(error);
      alert("写真のアップロードに失敗しました");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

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
    } else {
      setNotFound(true);
    }
  }

  useEffect(() => {
    getEvent();
    getPhotos();
  }, [id]);

  if (notFound) {
    return (
      <div className="event-detail">
        <p>予定が見つかりません</p>
        <p>
          <Link to="/">カレンダーに戻る</Link>
        </p>
      </div>
    );
  }

  if (event === null) {
    return <div>読み込み中...</div>;
  }

  const formatDate = (date) => {
    const [year, month, day] = date.split("-");
    return `${year}年${Number(month)}月${Number(day)}日`;
  };

  const formattedDate =
    event.endDate && event.endDate !== event.date
      ? `${formatDate(event.date)} 〜 ${formatDate(event.endDate)}`
      : formatDate(event.date);

  async function deleteEvent() {
    const confirmed = window.confirm("この予定を削除しますか？");

    if (confirmed) {
      for (const photo of photos) {
        await deleteObject(ref(storage, photo.path));
        await deleteDoc(doc(db, "photos", photo.id));
      }

      await deleteDoc(doc(db, "events", id));

      if (event.iconPath) {
        await deleteObject(ref(storage, event.iconPath)).catch(console.error);
      }
      navigate("/");
    }
  }

  return (
    <div className="event-detail">
      {oshi !== null && (
        <div>
          <OshiIcon oshi={oshi} /> {oshi.name}
        </div>
      )}

      <h1>
        {(event.icon || event.iconUrl) && (
          <>
            <OshiIcon
              oshi={{
                icon: event.icon,
                iconUrl: event.iconUrl,
                name: "予定のアイコン",
              }}
            />{" "}
          </>
        )}
        {event.title}
      </h1>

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

      <div className="photo-section">
        <p className="event-detail-label">写真</p>

        <label className="photo-add-button">
          写真を追加
          <input
            type="file"
            accept="image/*"
            onChange={addPhoto}
            disabled={uploading}
          />
        </label>

        {uploading && <p>アップロード中...</p>}

        <div className="photo-grid">
          {photos.map((photo) => (
            <div key={photo.id} className="photo-item">
              <a href={photo.url} target="_blank" rel="noreferrer">
                <img src={photo.url} alt="予定の写真" />
              </a>

              <button onClick={() => deletePhoto(photo)}>削除</button>
            </div>
          ))}
        </div>
      </div>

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
