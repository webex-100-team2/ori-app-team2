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
import { Link } from "react-router";
import "./MoneyPage.css";

const CATEGORIES = ["チケット", "グッズ", "遠征", "配信", "その他"];

function MoneyPage() {
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("チケット");
  const [item, setItem] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [expenses, setExpenses] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);

  async function getExpenses() {
    if (!auth.currentUser) {
      return;
    }

    const q = query(
      collection(db, "expenses"),
      where("uid", "==", auth.currentUser.uid),
      orderBy("date", "desc"),
    );

    const snapshot = await getDocs(q);

    setExpenses(
      snapshot.docs.map((d) => ({
        ...d.data(),
        id: d.id,
      })),
    );
  }

  useEffect(() => {
    getExpenses();
  }, []);

  async function saveExpense() {
    if (!date || !amount) {
      alert("日付と金額を入力してください");
      return;
    }

    if (!auth.currentUser) {
      alert("ログインしてください");
      return;
    }

    // 保存が終わるまでボタンを押せなくする（連打で支出が 2 件できるのを防ぐ）
    setSaving(true);

    try {
      if (editingId !== "") {
        await updateDoc(doc(db, "expenses", editingId), {
          date: date,
          amount: Number(amount),
          category: category,
          item: item,
        });
      } else {
        await addDoc(collection(db, "expenses"), {
          uid: auth.currentUser.uid,
          date: date,
          amount: Number(amount),
          category: category,
          item: item,
          createdAt: Date.now(),
        });
      }

      cancelEdit();

      await getExpenses();
    } catch (error) {
      console.error(error);
      alert("支出の保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(id) {
    if (!window.confirm("この支出を削除しますか？")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "expenses", id));

      await getExpenses();
    } catch (error) {
      console.error(error);
      alert("支出の削除に失敗しました");
    }
  }

  function editExpense(expense) {
    setDate(expense.date);
    setAmount(String(expense.amount));
    setCategory(expense.category);
    setItem(expense.item);
    setEditingId(expense.id);
  }

  function cancelEdit() {
    setDate("");
    setAmount("");
    setCategory("チケット");
    setItem("");
    setEditingId("");
  }

  function prevMonth() {
    if (month === 1) {
      setYear(year - 1);
      setMonth(12);
    } else {
      setMonth(month - 1);
    }
  }

  function nextMonth() {
    if (month === 12) {
      setYear(year + 1);
      setMonth(1);
    } else {
      setMonth(month + 1);
    }
  }

  const monthText = `${year}-${String(month).padStart(2, "0")}`;

  const monthExpenses = expenses.filter((expense) =>
    expense.date.startsWith(monthText),
  );

  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  const categoryTotals = CATEGORIES.map((category) => ({
    category: category,
    total: monthExpenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + expense.amount, 0),
  }));

  return (
    <div className="money-page">
      <h1>°˖✧ 推し活支出</h1>

      <Link to="/" className="money-back">
        ← カレンダーに戻る
      </Link>

      <div className="month-navigation">
        <button onClick={prevMonth}>前の月</button>

        <h2>
          {year}年{month}月
        </h2>

        <button onClick={nextMonth}>次の月</button>
      </div>

      <div className="money-form">
        <label>
          日付
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        <label>
          金額
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>

        <label>
          科目
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label>
          内容
          <input
            type="text"
            value={item}
            onChange={(e) => setItem(e.target.value)}
          />
        </label>

        <button
          className="money-save"
          onClick={saveExpense}
          disabled={saving}
        >
          {saving ? "保存中..." : editingId === "" ? "登録" : "保存"}
        </button>

        {editingId !== "" && <button onClick={cancelEdit}>キャンセル</button>}
      </div>

      <div className="expense-summary">
        <h2>合計：{total.toLocaleString()}円</h2>

        <div className="category-totals">
          {categoryTotals
            .filter((c) => c.total !== 0)
            .map((c) => (
              <p key={c.category}>
                {c.category}：{c.total.toLocaleString()}円
              </p>
            ))}
        </div>
      </div>

      <div className="expense-list">
        <h2>支出履歴</h2>
        {monthExpenses.length === 0 ? (
          <p>この月の支出はありません</p>
        ) : (
          monthExpenses.map((expense) => (
            <div className="expense-row" key={expense.id}>
              <span>{expense.date.slice(5).replace("-", "/")}</span>
              <span>{expense.category}</span>
              <span>{expense.item}</span>
              <span>{expense.amount.toLocaleString()}円</span>
              <button
                className="money-edit"
                onClick={() => editExpense(expense)}
              >
                編集
              </button>
              <button
                className="money-delete"
                onClick={() => deleteExpense(expense.id)}
              >
                削除
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default MoneyPage;
