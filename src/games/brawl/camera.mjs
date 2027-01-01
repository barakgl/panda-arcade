export const pitch = (7.8 * Math.PI) / 180;
// A recessed deck must project at the same height as the physics plane.
export function platformPosition([x, y], z) {
  return [x, y + z * Math.tan(pitch), z];
}
