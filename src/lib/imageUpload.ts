const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DIMENSION_PX = 2000;
const COMPRESSION_QUALITY = 0.85;

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "image/avif":
      return "avif";
    default:
      return "webp";
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image file."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export interface PreparedImageUpload {
  file: Blob;
  fileName: string;
  contentType: string;
}

/**
 * Validates image MIME type and 10 MB size limit, resizes down to max 2000px on
 * the long edge, compresses to WebP/JPEG (~0.85 quality), and generates a random filename.
 */
export async function compressAndPrepareImage(
  file: File
): Promise<PreparedImageUpload> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported file type. Please upload a JPEG, PNG, WebP, GIF, or AVIF image."
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("Image must be 10 MB or smaller.");
  }

  // Keep GIFs untouched to preserve animation
  if (file.type === "image/gif") {
    return {
      file,
      fileName: `${randomId()}.gif`,
      contentType: "image/gif",
    };
  }

  const img = await loadImage(file);
  const { naturalWidth: width, naturalHeight: height } = img;
  const longEdge = Math.max(width, height);
  const scale = longEdge > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / longEdge : 1;

  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      file,
      fileName: `${randomId()}.${extensionForMime(file.type)}`,
      contentType: file.type,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const preferredType = file.type === "image/png" ? "image/webp" : "image/jpeg";
  let compressed = await canvasToBlob(canvas, preferredType, COMPRESSION_QUALITY);
  let outputType = preferredType;

  if (!compressed && preferredType !== "image/jpeg") {
    compressed = await canvasToBlob(canvas, "image/jpeg", COMPRESSION_QUALITY);
    outputType = "image/jpeg";
  }

  if (!compressed) {
    return {
      file,
      fileName: `${randomId()}.${extensionForMime(file.type)}`,
      contentType: file.type,
    };
  }

  // Use the smaller payload when no resizing was needed
  if (scale === 1 && compressed.size >= file.size) {
    return {
      file,
      fileName: `${randomId()}.${extensionForMime(file.type)}`,
      contentType: file.type,
    };
  }

  return {
    file: compressed,
    fileName: `${randomId()}.${extensionForMime(outputType)}`,
    contentType: outputType,
  };
}
