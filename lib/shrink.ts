// Makes a photo small enough to send: at most 2,000 pixels on its longer side, as a JPEG.
export async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("This file can't be opened as a photo. Try a JPG or PNG.");
  });
  const scale = Math.min(1, 2000 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; // a see-through PNG would otherwise turn black
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [0.88, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (blob && blob.size < 3_800_000) return blob;
  }
  throw new Error("That photo is too big. Try a smaller one.");
}
