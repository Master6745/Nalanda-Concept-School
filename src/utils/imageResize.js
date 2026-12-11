export function resizeImageToDataUrl(file, maxWidth = 400, maxHeight = 400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function prepareAvatarDataUrl(file, maxBytes = 100 * 1024) {
  let dataUrl = await resizeImageToDataUrl(file, 360, 360, 0.82);
  if (new Blob([dataUrl]).size > maxBytes) {
    dataUrl = await resizeImageToDataUrl(file, 300, 300, 0.7);
  }
  if (new Blob([dataUrl]).size > maxBytes) {
    dataUrl = await resizeImageToDataUrl(file, 240, 240, 0.58);
  }
  return dataUrl;
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function prepareAadharCopyDataUrl(file, maxBytes = 550 * 1024) {
  if (file.type === 'application/pdf') {
    const dataUrl = await readFileAsDataUrl(file);
    if (new Blob([dataUrl]).size > maxBytes) {
      throw new Error('PDF file is too large. Please upload a PDF under 400 KB or a JPG/PNG image.');
    }
    return dataUrl;
  }

  let dataUrl = await resizeImageToDataUrl(file, 1200, 1200, 0.85);
  if (new Blob([dataUrl]).size > maxBytes) {
    dataUrl = await resizeImageToDataUrl(file, 1000, 1000, 0.72);
  }
  if (new Blob([dataUrl]).size > maxBytes) {
    dataUrl = await resizeImageToDataUrl(file, 800, 800, 0.6);
  }
  return dataUrl;
}
