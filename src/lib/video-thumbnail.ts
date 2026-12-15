/** Capture a frame from a local upload, only from an admin event handler. */
export async function captureVideoThumbnail(file: Blob): Promise<File> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("ভিডিওর ছবি তৈরি করা যায়নি।"));
      video.src = url;
      video.load();
    });
    if (video.duration > 0.2) {
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(new Error("ভিডিওর ছবি তৈরি করা যায়নি।"));
        video.currentTime = Math.min(1, video.duration / 2);
      });
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(540, video.videoWidth);
    canvas.height = Math.round((canvas.width * video.videoHeight) / video.videoWidth);
    const ctx = canvas.getContext("2d");
    if (!ctx || !canvas.width || !canvas.height) throw new Error("ভিডিওর ছবি তৈরি করা যায়নি।");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error("ভিডিওর ছবি তৈরি করা যায়নি।"))),
        "image/jpeg",
        0.85,
      ),
    );
    return new File([blob], "thumbnail.jpg", { type: "image/jpeg" });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
