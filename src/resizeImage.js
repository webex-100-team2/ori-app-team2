// 画像を縮めて JPEG にする。長い辺が maxSize（px）を超えないようにする
// スマホの写真は 5MB を超えることが多く、Storage のルールで弾かれるので、アップロードの前に必ず通す
export async function resizeImage(file, maxSize) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error("画像を変換できませんでした"));
        } else {
          resolve(blob);
        }
      },
      "image/jpeg",
      0.85,
    );
  });
}
