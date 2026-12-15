import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "../../firebase.js";
import "./LoginPage.css";

function LoginPage() {
  const login = async () => {
    await signInWithPopup(auth, new GoogleAuthProvider());
  };

  return (
    <div className="login-page">
      <h1>推し活カレンダー</h1>
      <button onClick={login}>Google でログイン</button>
    </div>
  );
}

export default LoginPage;
