import "./OshiIcon.css";

// 推しのアイコン。画像（iconUrl）があれば画像を、なければ絵文字（icon）を出す
// 大きさはまわりの文字の大きさに合わせる。大きくしたいときは、外側の font-size を変える
function OshiIcon({ oshi }) {
  if (oshi.iconUrl) {
    return <img className="oshi-icon-image" src={oshi.iconUrl} alt={oshi.name} />;
  }
  return <span>{oshi.icon}</span>;
}

export default OshiIcon;
