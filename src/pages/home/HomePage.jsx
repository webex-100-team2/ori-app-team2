import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db, auth } from "../../firebase";
import { getTypeColor } from "../../eventTypes";
import OshiIcon from "../../components/OshiIcon";
import "./HomePage.css";

// 年・月・日を "YYYY-MM-DD" 形式の文字列にする関数
const formatDate = (y, m, d) => {
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
};

// 予定に自分のアイコンがあればそれを、なければ推しのアイコンを出す
const getIconSource = (event, oshi) => {
  if (event.icon || event.iconUrl) {
    return { icon: event.icon, iconUrl: event.iconUrl, name: event.title };
  }
  return oshi;
};

export default function HomePage(props) {
  const navigate = useNavigate();

  const logout = async () => {
    await signOut(auth);
  };

  // 今日の日付（年・月・日）
  const today = new Date();
  const todayStr = formatDate(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate(),
  );

  // カレンダー表示用の年月（month は 1〜12）
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  // Firestore から取得した予定一覧と推し一覧
  const [events, setEvents] = useState([]);
  const [oshis, setOshis] = useState([]);

  // 選択中の日付（初期値は今日）
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // 自分の予定を date の古い順・time の早い順で取得する
  const getEvents = async (uid) => {
    const q = query(
      collection(db, "events"),
      where("uid", "==", uid),
      orderBy("date", "asc"),
      orderBy("time", "asc"),
    );

    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setEvents(list);
  };

  // 自分の推し一覧を取得する
  const getOshis = async (uid) => {
    const q = query(collection(db, "oshis"), where("uid", "==", uid));

    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setOshis(list);
  };

  // 画面表示時にログインユーザーを確認して予定と推しを取得
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        getEvents(user.uid);
        getOshis(user.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  // 「前の月」ボタン
  const handlePrevMonth = () => {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  };

  // 「次の月」ボタン
  const handleNextMonth = () => {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  };

  // カレンダーのマス配列を作成（1日より前の空白 + 1日〜最終日）
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const lastDate = new Date(year, month, 0).getDate();

  const calendarDays = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= lastDate; d++) {
    calendarDays.push(d);
  }

  // 選択中の日付の予定一覧
  const selectedEvents = events.filter(
    (event) =>
      event.date <= selectedDate &&
      selectedDate <= (event.endDate || event.date),
  );

  // 曜日に応じた文字色（0:日曜=赤, 6:土曜=青）
  const getDayTextColor = (dayOfWeekIndex) => {
    if (dayOfWeekIndex === 0) return "#e11d48";
    if (dayOfWeekIndex === 6) return "#2563eb";
    return "#654f75";
  };

  return (
    <div className="home">
      {/* ヘッダー：ユーザー名・ページリンク・ログアウト */}
      <div className="home-header">
        <p className="home-user">{props.user.displayName} さん</p>
        <div className="home-nav">
          <Link to="/oshis">推し</Link>
          <Link to="/money">支出</Link>
          <button onClick={logout}>ログアウト</button>
        </div>
      </div>

      {/* 年月と月の切り替えボタン */}
      <div className="home-month-nav">
        <button onClick={handlePrevMonth}>前の月</button>
        <h2>
          {year}年{month}月
        </h2>
        <button onClick={handleNextMonth}>次の月</button>
      </div>

      {/* カレンダー本体（日曜始まり7列） */}
      <div className="home-calendar">
        {/* 曜日ヘッダー */}
        {weekdays.map((day, idx) => (
          <div
            key={day}
            className="home-weekday"
            style={{ color: getDayTextColor(idx) }}
          >
            {day}
          </div>
        ))}

        {/* 日付のマス */}
        {calendarDays.map((day, index) => {
          const dayOfWeek = index % 7;

          // 1日より前の空白マス
          if (!day) {
            return <div key={index} className="home-day-empty" />;
          }

          const dateStr = formatDate(year, month, day);
          const dayEvents = events.filter(
            (event) =>
              event.date <= dateStr && dateStr <= (event.endDate || event.date),
          );
          const isToday = dateStr === todayStr;
          const isSelected = dateStr === selectedDate;

          // マスの背景色（選択中：淡いピンク / 今日：淡い黄色 / 通常：白）
          let bgColor = "#ffffff";
          if (isSelected) {
            bgColor = "#ffe0ef";
          } else if (isToday) {
            bgColor = "#fff0c7";
          }

          return (
            <div
              key={index}
              className="home-day"
              onClick={() => setSelectedDate(dateStr)}
              style={{ backgroundColor: bgColor }}
            >
              {/* 日付の数字 */}
              <div
                style={{
                  fontWeight: isToday ? "bold" : "normal",
                  color: getDayTextColor(dayOfWeek),
                }}
              >
                {day}
              </div>

              {/* 予定がある日の丸い枠（最大3つ＋超過分は +数字） */}
              <div className="home-day-events">
                {dayEvents.slice(0, 3).map((event) => {
                  const iconSource = getIconSource(
                    event,
                    oshis.find((o) => o.id === event.oshiId),
                  );
                  return (
                    <span
                      key={event.id}
                      className="home-day-event-dot"
                      style={{
                        border: `2px solid ${getTypeColor(event.type)}`,
                      }}
                    >
                      {iconSource ? <OshiIcon oshi={iconSource} /> : null}
                    </span>
                  );
                })}
                {dayEvents.length > 3 && (
                  <span className="home-day-event-more">
                    +{dayEvents.length - 3}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 選択した日の予定一覧と「予定を追加」ボタン */}
      <div className="home-selected-section">
        <div className="home-selected-header">
          <h3>{selectedDate} の予定</h3>
          <button
            className="home-add-button"
            onClick={() => navigate("/events/new")}
          >
            予定を追加
          </button>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="home-empty-message">予定はありません</p>
        ) : (
          <ul className="home-event-list">
            {selectedEvents.map((event) => {
              const iconSource = getIconSource(
                event,
                oshis.find((o) => o.id === event.oshiId),
              );
              return (
                <li
                  key={event.id}
                  className="home-event-item"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  <span
                    className="home-event-dot"
                    style={{
                      border: `2px solid ${getTypeColor(event.type)}`,
                    }}
                  >
                    {iconSource ? <OshiIcon oshi={iconSource} /> : null}
                  </span>
                  {event.time && <strong>{event.time}</strong>}
                  <span>{event.title}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
