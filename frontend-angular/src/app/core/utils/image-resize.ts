// Reconstructed from the production bundle's shared image helper (chunk-SRLOGXBP.js), which the
// setup-profile and profile pages use. Logic, limits and JPEG quality match the bundle.
// The function and constant names are recovery names; the bundle's are minified.

const MAX_IMAGE_SIZE = 400;
const JPEG_QUALITY = 0.78;

/**
 * Loads an image file, scales it down to fit within 400x400 px (keeping the aspect ratio;
 * smaller images keep their size), and returns it as a JPEG data URL at quality 0.78.
 * Rejects if the image can't be loaded, the canvas has no 2D context, or encoding fails.
 */
export function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > MAX_IMAGE_SIZE || height > MAX_IMAGE_SIZE) {
        if (width > height) {
          height = Math.round((height * MAX_IMAGE_SIZE) / width);
          width = MAX_IMAGE_SIZE;
        } else {
          width = Math.round((width * MAX_IMAGE_SIZE) / height);
          height = MAX_IMAGE_SIZE;
        }
      }
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas not supported'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      try {
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };

    img.src = objectUrl;
  });
}
