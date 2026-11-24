export interface EncodedImage {
  base64: string;
  preview: string;
}

export function base64Payload(dataUrl: string): string {
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

export async function sourceToPayload(source: string): Promise<EncodedImage> {
  if (source.startsWith('data:image/')) {
    const preview = await compressDataUrl(source);
    return { base64: base64Payload(preview), preview };
  }
  if (source.startsWith('data:')) {
    return { base64: base64Payload(source), preview: '' };
  }
  const response = await fetch(source);
  return fileToPayload(await response.blob());
}

export async function fileToPayload(file: Blob): Promise<EncodedImage> {
  const dataUrl = await blobToDataUrl(file);
  if (!file.type.startsWith('image/')) {
    return { base64: base64Payload(dataUrl), preview: '' };
  }
  const preview = await compressDataUrl(dataUrl);
  return { base64: base64Payload(preview), preview };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'));
    reader.readAsDataURL(blob);
  });
}

function compressDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        resolve(dataUrl);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}
