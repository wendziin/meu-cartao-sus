const MAX_SIDE = 1600;
const QUALITY = 0.82;

function shrink(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('canvas indisponível'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', QUALITY));
    };
    img.onerror = () => reject(new Error('imagem inválida'));
    img.src = src;
  });
}

/**
 * Reduz a imagem escolhida antes de guardar: o cartão é pequeno e o
 * localStorage tem limite, então uma foto de celular de 8 MB não serve.
 */
export function downscaleImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  return shrink(url).then(
    (result) => {
      URL.revokeObjectURL(url);
      return result;
    },
    (error) => {
      URL.revokeObjectURL(url);
      throw error;
    },
  );
}

/** Mesma redução, para imagens que já chegam como data URL (ex.: geradas pela IA). */
export function downscaleDataUrl(dataUrl: string): Promise<string> {
  return shrink(dataUrl);
}
