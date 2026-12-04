import { useState } from "react";
import { useNavigate } from "react-router";
import { EVENT_TYPES, TICKET_STATUSES } from "../../eventTypes.js";
import "./EventFormPage.css";

function EventFormPage() {
  const navigate =useNavigate();
  
  //7個の要素
  const[title,setTitle]=useState("");
  const[date,setDate]=useState("");
  const[time,setTime]=useState("");
  const[place,setPlace]=useState("");
  const[type,setType]=useState("");
  const[ticket,setTicket]=useState("");
  const[memo,setMemo]=useState("");
 
  return (
    <div>
      
      <h1>予定の登録・編集</h1>
      <form>
        <div>
          <label>タイトル</label>
          <input type="text"></input>
        </div>
        
        <div>
          <label>日付</label>
          <input type="date"></input>
        </div>

        <div>
          <label>時間</label>
          <input type="time"></input>
        </div>
        
        <div>
          <label>メモ</label>
          <textarea></textarea>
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
        <button type ="submit">保存</button>
      </form>
    </div>


  );
}

export default EventFormPage;
