// A small, fixed-size RGB565 raster. No image files or metadata cross the socket.
export const SIDE = 96;
export function isAvatar(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === "" ||
      (value.length === (SIDE * SIDE * 2 * 4) / 3 &&
        !/[^A-Za-z0-9+/]/.test(value)))
  );
}
