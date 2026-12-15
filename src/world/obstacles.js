// Bewegende obstakels op straat (zoals de ijscokar): voorbijgangers lopen er netjes omheen.
export const OBSTACLES = new Set(); // { pos: Vector3, hx, hz } (halve breedte en diepte)

/** Duw een positie buiten alle obstakels (langs z, de kant op waar hij al zat). */
export function avoidObstacles(pos, pad = 0.35) {
  for (const o of OBSTACLES) {
    if (!o.on) continue;
    const dx = pos.x - o.pos.x,
      dz = pos.z - o.pos.z;
    const ex = o.hx + pad,
      ez = o.hz + pad;
    if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
      const s = dz >= 0 ? 1 : -1;
      pos.z = o.pos.z + s * ez;
    }
  }
}
