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
  const[type,setType]=useState("ライブ・イベント");
  const[ticket,setTicket]=useState("");
  const[memo,setMemo]=useState("");
 
  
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
        const navigate=useNavigate();
        const saveEvent=async(e)=>{
          e className="preventDefault"();

          if (title||!date){
            alert("タイトルと日付を入力してください");
          return;
        }

        await addDoc(collection(db,"events"),{
          uid: auth.currentUser? auth.currentUser.uid: "",
          title,
          date,
          time,
          place,
          type,
          ticket,
          memo,
          oshiId: "",
          createdAt: Date.now(),
        });

        navigate("/");
      };
      <form className="event-form" onSubmit={saveEvent}>
        <button type ="submit">保存</button>
      </form>
    </div>

    <div className="form-buttons">
      <button type="submit">保存</button>
      <button type="button" onClick={()=> navigate(-1)}>キャンセル</button>
    </div>

    const{id}=usePramas();

    useEffect(()=>{
      if(!id)return;

      const fetchEvent=async()=>{
        const docREf =doc(db, "events",id);
        const docSnap =await getDoc(docRef);

        if (docSnap.exists())=> {
          const data=docSanp.data();
          setTitle(data.title || "");
          setDate(data.date || "");
          setTime(data.time || "");
          setPlace(data.place || "");
          setType(data.type || "ライブ・イベント");
          setTicket(data.ticket || "");
          setMemo(data.memo || "");
        }
      };
      fetchEvent();
    },[id]);

<h1>{id ? "予定の編集" : "予定の登録"}</h1>

  
}


export default EventFormPage;
