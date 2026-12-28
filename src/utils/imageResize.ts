const MAX_DIMENSION = 900;
const JPEG_QUALITY = 0.78;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Formato inválido'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFiles(
  fileList: FileList | File[],
  maxCount: number,
): Promise<string[]> {
  const files = Array.from(fileList)
    .filter((f) => f.type.startsWith('image/'))
    .slice(0, maxCount);

  const results: string[] = [];

  for (const file of files) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImage(dataUrl);
      const ratio = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * ratio));
      const height = Math.max(1, Math.round(img.height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        results.push(dataUrl);
        continue;
      }
      ctx.drawImage(img, 0, 0, width, height);
      results.push(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
    } catch {
      // Skip unreadable file silently
    }
  }

  return results;
}
