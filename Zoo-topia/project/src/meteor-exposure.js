// Keep bright samples from the actual framebuffer. The tripod stays still
// while scenery nearer than the sky naturally occludes the meteors.
export function meteorExposure() {
  const plate = document.createElement("canvas");
  let ctx,
    last = -1,
    start = null,
    frames = 0;
  return {
    sample(source, time) {
      if (start === null) {
        start = time;
        const k = Math.min(1, 1050 / source.width, 900 / source.height);
        plate.width = Math.max(1, Math.round(source.width * k));
        plate.height = Math.max(1, Math.round(source.height * k));
        ctx = plate.getContext("2d");
        ctx.globalCompositeOperation = "lighten";
      }
      if (time - last >= 1 / 15 || !frames) {
        ctx.drawImage(source, 0, 0, plate.width, plate.height);
        last = time;
        frames++;
      }
      return time - start >= 6 ? plate : null;
    },
    get frames() {
      return frames;
    },
    get left() {
      return start === null ? 6 : Math.max(0, 6 - (last - start));
    },
  };
}
