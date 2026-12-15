// The chosen picture, at most 256px a side, as a data URL: any photo fits in the request. null when it is not an image.
export async function shrinkImage(file: File) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return null;
  const k = Math.min(1, 256 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * k));
  canvas.height = Math.max(1, Math.round(img.height * k));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.92); // PNG in browsers that cannot write WebP
}
