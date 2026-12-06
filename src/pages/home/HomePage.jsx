import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db, auth } from "../../firebase";
import { getTypeColor } from "../../eventTypes";

// 年・月・日を "YYYY-MM-DD" 形式の文字列にする関数
const formatDate = (y, m, d) => {
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
};

export default function HomePage() {
  const navigate = useNavigate();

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

  // Firestore から取得した予定一覧
  const [events, setEvents] = useState([]);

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

  // 画面表示時にログインユーザーを確認して予定を取得
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        getEvents(user.uid);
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
  const selectedEvents = events.filter((event) => event.date === selectedDate);

  // 曜日に応じた文字色（0:日曜=赤, 6:土曜=青）
  const getDayTextColor = (dayOfWeekIndex) => {
    if (dayOfWeekIndex === 0) return "#e11d48";
    if (dayOfWeekIndex === 6) return "#2563eb";
    return "#1f2937";
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "16px" }}>
      {/* ========================================================= */}
      {/* 既存のログインユーザー名とログアウトボタンをここ残す       */}
      {/* ========================================================= */}

      {/* 年月と月の切り替えボタン */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <button onClick={handlePrevMonth}>前の月</button>
        <h2 style={{ margin: 0 }}>
          {year}年{month}月
        </h2>
        <button onClick={handleNextMonth}>次の月</button>
      </div>

      {/* カレンダー本体（日曜始まり7列） */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          borderTop: "1px solid #d1d5db",
          borderLeft: "1px solid #d1d5db",
        }}
      >
        {/* 曜日ヘッダー */}
        {weekdays.map((day, idx) => (
          <div
            key={day}
            style={{
              textAlign: "center",
              fontWeight: "bold",
              padding: "8px 0",
              borderRight: "1px solid #d1d5db",
              borderBottom: "1px solid #d1d5db",
              backgroundColor: "#f9fafb",
              color: getDayTextColor(idx),
            }}
          >
            {day}
          </div>
        ))}

        {/* 日付のマス */}
        {calendarDays.map((day, index) => {
          const dayOfWeek = index % 7;

          // 1日より前の空白マス
          if (!day) {
            return (
              <div
                key={index}
                style={{
                  aspectRatio: "1 / 1",
                  borderRight: "1px solid #d1d5db",
                  borderBottom: "1px solid #d1d5db",
                  backgroundColor: "#f9fafb",
                }}
              />
            );
          }

          const dateStr = formatDate(year, month, day);
          const dayEvents = events.filter((event) => event.date === dateStr);
          const isToday = dateStr === todayStr;
          const isSelected = dateStr === selectedDate;

          // マスの背景色（選択中：水色 / 今日：淡い黄色 / 通常：白）
          let bgColor = "#ffffff";
          if (isSelected) {
            bgColor = "#e0f2fe";
          } else if (isToday) {
            bgColor = "#fef9c3";
          }

          return (
            <div
              key={index}
              onClick={() => setSelectedDate(dateStr)}
              style={{
                aspectRatio: "1 / 1",
                borderRight: "1px solid #d1d5db",
                borderBottom: "1px solid #d1d5db",
                padding: "4px",
                cursor: "pointer",
                backgroundColor: bgColor,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                boxSizing: "border-box",
              }}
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
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "3px",
                  marginTop: "4px",
                  flexWrap: "wrap",
                }}
              >
                {dayEvents.slice(0, 3).map((event) => (
                  <span
                    key={event.id}
                    style={{
                      display: "inline-block",
                      width: "14px",
                      height: "14px",
                      borderRadius: "50%",
                      border: `2px solid ${getTypeColor(event.type)}`,
                      boxSizing: "border-box",
                    }}
                  />
                ))}
                {dayEvents.length > 3 && (
                  <span style={{ fontSize: "11px", fontWeight: "bold" }}>
                    +{dayEvents.length - 3}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 選択した日の予定一覧と「予定を追加」ボタン */}
      <div style={{ marginTop: "20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <h3 style={{ margin: 0 }}>{selectedDate} の予定</h3>
          <button onClick={() => navigate("/events/new")}>予定を追加</button>
        </div>

        {selectedEvents.length === 0 ? (
          <p style={{ color: "#6b7280" }}>予定はありません</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {selectedEvents.map((event) => (
              <li
                key={event.id}
                onClick={() => navigate(`/events/${event.id}`)}
                style={{
                  padding: "12px",
                  marginBottom: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "12px",
                    height: "12px",
                    borderRadius: "50%",
                    border: `2px solid ${getTypeColor(event.type)}`,
                    flexShrink: 0,
                  }}
                />
                {event.time && <strong>{event.time}</strong>}
                <span>{event.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
