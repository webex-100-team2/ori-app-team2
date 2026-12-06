import { useState } from "react";

export default function HomePage() {
  // 今日の年と月を取得（getMonth() は 0〜11 なので +1 する）
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  // 「前の月」を押したときの処理
  const handlePrevMonth = () => {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  };

  // 「次の月」を押したときの処理
  const handleNextMonth = () => {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  };

  return (
    <div>
      {/* 既存のログインユーザー名やログアウトボタンはそのまま残す */}

      {/* 年月と切り替えボタン */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button onClick={handlePrevMonth}>前の月</button>
        <h2>
          {year}年{month}月
        </h2>
        <button onClick={handleNextMonth}>次の月</button>
      </div>
    </div>
  );
}
