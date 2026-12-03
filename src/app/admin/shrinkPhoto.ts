/**
 * Makes a photo small in the browser before it is sent: at most 1000 px, as
 * a JPEG. Drawing it again also removes hidden data, such as the GPS
 * position that phones save in photos.
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  // "data:image/jpeg;base64,AAAA…" → only the part after the comma
  return canvas.toDataURL("image/jpeg", 0.75).split(",")[1];
}
