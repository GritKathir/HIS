export function safeImageSrc(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  if (
    value.startsWith('data:image/') ||
    value.startsWith('blob:') ||
    value.startsWith('https://') ||
    value.startsWith('capacitor://') ||
    value.startsWith('ionic://') ||
    value.startsWith('http://localhost')
  ) {
    return value;
  }

  return null;
}
