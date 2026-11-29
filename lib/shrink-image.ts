// Makes a picture small enough to upload: at most `maxSide` pixels, saved as
// JPEG. Small JPG/PNG/WEBP files are kept as they are. null = the browser
// cannot read it (e.g. iPhone HEIC on Windows).
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export async function shrinkImage(file: File, maxSide = 1000, keepBelowBytes = 2 * 1024 * 1024): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale == 1 && ACCEPTED.includes(file.type) && file.size < keepBelowBytes) {
      bitmap.close();
      return file; // already small
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (context == null) return null;
    context.fillStyle = "#ffffff"; // transparent PNGs get a white background
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  }
}
