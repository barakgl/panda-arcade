import { SIDE, isAvatar } from "./avatar";
const key = "arcade-selfie-v1";
export const faces = new Map<string, string>();
export function savedFace() {
  const data = localStorage.getItem(key);
  return isAvatar(data) ? data : "";
}
export function storeFace(data: string) {
  if (data) localStorage.setItem(key, data);
  else localStorage.removeItem(key);
}
function canvas(w = SIDE, h = SIDE) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
function encode(ctx: CanvasRenderingContext2D) {
  const bytes = ctx.getImageData(0, 0, SIDE, SIDE).data;
  let binary = "";
  for (let i = 0; i < bytes.length; i += 4) {
    const pixel =
      ((bytes[i] >> 3) << 11) |
      ((bytes[i + 1] >> 2) << 5) |
      (bytes[i + 2] >> 3);
    binary += String.fromCharCode(pixel >> 8, pixel & 255);
  }
  return btoa(binary);
}
export function sheet(data: string, frontOnly = false) {
  const raw = atob(data),
    ctx = canvas(),
    img = ctx.createImageData(SIDE, SIDE);
  for (let i = 0; i < raw.length; i += 2) {
    const pixel = raw.charCodeAt(i) * 256 + raw.charCodeAt(i + 1);
    img.data.set(
      [
        ((pixel >> 11) * 255) / 31,
        (((pixel >> 5) & 63) * 255) / 63,
        ((pixel & 31) * 255) / 31,
        255,
      ],
      2 * i,
    );
  }
  ctx.putImageData(img, 0, 0);
  const out = canvas(frontOnly ? SIDE : 2 * SIDE);
  for (let i = 0; i < (frontOnly ? 1 : 2); i++) {
    out.save();
    out.translate(i * SIDE, 0);
    out.beginPath();
    out.ellipse(48, 48, 38, 46, 0, 0, 2 * Math.PI);
    out.fillStyle = i ? "#c98e48" : "#fff8e1";
    out.fill();
    if (!i) {
      out.beginPath();
      out.ellipse(48, 48, 35, 43, 0, 0, 2 * Math.PI);
      out.clip();
      out.drawImage(ctx.canvas, 0, 0);
    }
    out.restore();
  }
  return out.canvas;
}
export function photoEditor(choose: (data: string) => void) {
  const modal = document.querySelector<HTMLDialogElement>("#photo")!;
  const preview = document.querySelector<HTMLImageElement>("#crop")!;
  const zoom = document.querySelector<HTMLInputElement>("#zoom")!;
  const use = document.querySelector<HTMLButtonElement>("#usePhoto")!;
  const message = document.querySelector<HTMLElement>("#photoMessage")!;
  let image: HTMLImageElement | null = null,
    x = 0,
    y = 0,
    url = "",
    result = "",
    version = 0;
  function reset() {
    version++;
    if (url) URL.revokeObjectURL(url);
    url = "";
    image = null;
    result = "";
    preview.removeAttribute("src");
    use.disabled = true;
    zoom.value = "1";
    message.textContent = "";
    document.getElementById("cropArea")!.hidden = true;
  }
  function draw() {
    if (!image) return;
    const w = image.naturalWidth,
      h = image.naturalHeight;
    const size = Math.min(w, h) / Number(zoom.value);
    x = Math.max(size / 2, Math.min(w - size / 2, x));
    y = Math.max(size / 2, Math.min(h - size / 2, y));
    const ctx = canvas();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.beginPath();
    ctx.ellipse(48, 48, 35, 43, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      image,
      x - size / 2,
      y - size / 2,
      size,
      size,
      0,
      0,
      SIDE,
      SIDE,
    );
    result = encode(ctx);
    preview.src = sheet(result, true).toDataURL();
  }
  for (const id of ["camera", "library"]) {
    const input = document.getElementById(id) as HTMLInputElement;
    input.onchange = async () => {
      const file = input.files?.[0];
      input.value = "";
      if (!file) return;
      reset();
      if (
        file.size > 20 * 1024 * 1024 ||
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/heic",
          "image/heif",
          "image/avif",
        ].includes(file.type)
      ) {
        message.textContent = "Choose a photo smaller than 20 MB.";
        return;
      }
      const v = version;
      const img = new Image();
      url = URL.createObjectURL(file);
      img.src = url;
      try {
        await img.decode();
        if (version !== v) return;
        image = img;
        x = img.naturalWidth / 2;
        y = img.naturalHeight / 2;
        draw();
        document.getElementById("cropArea")!.hidden = false;
        use.disabled = false;
      } catch {
        if (version === v) {
          reset();
          message.textContent =
            "Try a JPEG or PNG, or keep your illustrated face.";
        }
      }
    };
  }
  let startX = 0,
    startY = 0;
  preview.onpointerdown = (e) => {
    preview.setPointerCapture(e.pointerId);
    startX = e.clientX;
    startY = e.clientY;
  };
  preview.onpointermove = (e) => {
    if (!image || !preview.hasPointerCapture(e.pointerId)) return;
    const scale =
      Math.min(image.naturalWidth, image.naturalHeight) /
      Number(zoom.value) /
      preview.clientWidth;
    x -= (e.clientX - startX) * scale;
    y -= (e.clientY - startY) * scale;
    startX = e.clientX;
    startY = e.clientY;
    draw();
  };
  zoom.oninput = draw;
  modal.onclose = reset;
  use.onclick = () => {
    if (result) {
      choose(result);
      modal.close();
    }
  };
  document.getElementById("skipPhoto")!.onclick = () => modal.close();
  return () => {
    reset();
    modal.showModal();
  };
}
