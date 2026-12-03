const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const TARGET_BYTES = Math.floor(MAX_UPLOAD_BYTES * 0.92);
const MAX_EDGE = 1440;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("This browser could not compress the selected photo."));
    }, type, quality);
  });
}

/** Compress large profile photos in the browser before sending them to Storage. */
export async function compressAvatarImage(file: File): Promise<File> {
  if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Choose a JPG, PNG, WebP or AVIF photo.");
  }
  if (file.size <= TARGET_BYTES) return file;
  if (file.size > 24 * 1024 * 1024) {
    throw new Error("That photo is unusually large. Choose an image below 24 MB and try again.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo could not be opened by the browser. Try saving it as JPG, PNG or WebP.");
  }

  try {
    let scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: true });
      if (!context) throw new Error("Photo compression is not available in this browser.");
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const qualities = [0.88, 0.82, 0.76, 0.7, 0.64, 0.58];
      for (const quality of qualities) {
        let blob = await canvasBlob(canvas, "image/webp", quality);
        let extension = "webp";
        if (blob.type !== "image/webp") {
          blob = await canvasBlob(canvas, "image/jpeg", quality);
          extension = "jpg";
        }
        if (blob.size <= TARGET_BYTES) {
          const baseName = file.name.replace(/\.[^.]+$/, "") || "profile-photo";
          return new File([blob], `${baseName}-compressed.${extension}`, {
            type: blob.type,
            lastModified: Date.now(),
          });
        }
      }
      scale *= 0.78;
    }
    throw new Error("This image could not be reduced below 2 MB. Try a smaller photo.");
  } finally {
    bitmap.close();
  }
}
