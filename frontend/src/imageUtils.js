export const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
export const TARGET_COMPRESSED_BYTES = 600 * 1024; // 600 KB target for crisp OCR + later Firestore limit

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateSelectedFile(file, label) {
  if (!file) {
    return `${label}: no file selected.`;
  }
  const type = (file.type || "").toLowerCase();
  const isAllowedByExt = /\.(jpe?g|png|webp|heic|heif|pdf)$/i.test(file.name || "");
  if (type && !ALLOWED_TYPES.has(type)) {
    return `${label}: unsupported file type. Please choose an image or PDF.`;
  }
  if (!type && !isAllowedByExt) {
    return `${label}: unsupported file type. Please choose an image or PDF.`;
  }
  if (file.size === 0) {
    return `${label}: the selected file is empty.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `${label}: file is ${formatBytes(file.size)}, which exceeds the 4 MB limit.`;
  }
  return null;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image in browser."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image compression failed."));
          return;
        }
        resolve(blob);
      },
      type,
      quality
    );
  });
}

/**
 * Compress images in the browser using Canvas while keeping OCR text readable.
 * PDFs (and formats browsers can't decode, like HEIC on Chrome) are returned as-is
 * after size validation.
 */
export async function prepareFileForUpload(file, label) {
  const validationError = validateSelectedFile(file, label);
  if (validationError) {
    throw new Error(validationError);
  }

  const mime = (file.type || "").toLowerCase();
  const isPdf = mime === "application/pdf" || /\.pdf$/i.test(file.name || "");
  if (isPdf) {
    return {
      file,
      originalSize: file.size,
      finalSize: file.size,
      compressed: false,
    };
  }

  let img;
  try {
    img = await loadImage(file);
  } catch {
    // e.g. HEIC on browsers without native HEIC canvas decode: send original if <= 4 MB
    return {
      file,
      originalSize: file.size,
      finalSize: file.size,
      compressed: false,
    };
  }

  const maxDimensions = [1600, 1280, 1024];
  const qualities = [0.82, 0.72, 0.62, 0.5];
  let bestBlob = null;

  for (const maxDim of maxDimensions) {
    let { width, height } = img;
    const longest = Math.max(width, height);
    if (longest > maxDim) {
      const scale = maxDim / longest;
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    // White background so transparent PNGs compress cleanly to JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, "image/jpeg", quality);
      if (!bestBlob || blob.size < bestBlob.size) {
        bestBlob = blob;
      }
      if (blob.size <= TARGET_COMPRESSED_BYTES) {
        const baseName = (file.name || "photo").replace(/\.[^.]+$/, "");
        const compressedFile = new File([blob], `${baseName}.jpg`, {
          type: "image/jpeg",
        });
        // Keep original only if original was already smaller and JPEG
        if (compressedFile.size >= file.size && mime === "image/jpeg") {
          return {
            file,
            originalSize: file.size,
            finalSize: file.size,
            compressed: false,
          };
        }
        return {
          file: compressedFile,
          originalSize: file.size,
          finalSize: compressedFile.size,
          compressed: true,
        };
      }
    }
  }

  if (bestBlob && bestBlob.size <= MAX_FILE_BYTES) {
    const baseName = (file.name || "photo").replace(/\.[^.]+$/, "");
    const compressedFile = new File([bestBlob], `${baseName}.jpg`, {
      type: "image/jpeg",
    });
    return {
      file: compressedFile,
      originalSize: file.size,
      finalSize: compressedFile.size,
      compressed: true,
    };
  }

  return {
    file,
    originalSize: file.size,
    finalSize: file.size,
    compressed: false,
  };
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file data."));
    reader.readAsDataURL(file);
  });
}
