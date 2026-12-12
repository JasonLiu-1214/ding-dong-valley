// Coordinates are shared with the spiral, its landing and the room shell.
export const stairCenter = [6.7, -7.52],
  stairStart = 2.08,
  stairTurn = 0.146;
export const landingHeight = 2.61;
export function salonSpace(x, z, y, margin = 0.2) {
  if (loftSpace(x, z, y, margin)) return true;
  if (z < -6.63) {
    if (
      x < 3.99 + margin ||
      x > 10.15 - margin ||
      z < -9.92 + margin ||
      y > 5.62 - margin
    )
      return false;
    // Only the arched opening connects the two rooms.
    if (z > -7.1 && (Math.abs(x - 5.43) > 1.28 - margin || y > 3.28 - margin))
      return false;
    return true;
  }
  // The entrance wall cuts diagonally across the southwest corner.
  return (
    Math.abs(x) < 8 - margin &&
    z < 6.88 - margin &&
    z - x < 9.73 - margin * 1.42 &&
    y < 4.05 - margin
  );
}
export function salonFurnitureAt(x, z) {
  if (x >= 10.15) {
    if (x > 14.22 && z > -11.58 && z < -9.64) return landingHeight + 1.1;
    if (x > 14.27 && z > -8.25 && z < -6.36) return landingHeight + 1.33;
    if (Math.abs(x - 12.9) < .71 && (Math.abs(z + 17.37) < .49 || Math.abs(z + .43) < .49)) return landingHeight + 1.44;
    return 0;
  }
  const dx = x - 2.29,
    dz = z - 3.23,
    c = Math.cos(0.16),
    s = Math.sin(0.16);
  if (
    Math.abs(dx * c - dz * s) < 3.02 &&
    Math.abs(dx * s + dz * c - 0.12) < 1.42
  )
    return 2.52;
  if (((x + 0.48) / 1.82) ** 2 + ((z + 0.18) / 1.34) ** 2 < 1) return 0.91;
  if (x > 6.74 && Math.abs(z + 2.28) < 1.43) return 2.58;
  if (z < -5.64 && z > -6.86 && x > -3.48 && x < 2.72) return 3.4;
  if (x > 7.02 && Math.abs(z - 0.21) < 1.23) return 2.75;
  return 0;
}

// The loft's north and south doors lead to separate suspended rooms.
export const loft = { x: [10.15, 15.1], z: [-11.85, -5.95] };
export const loftDoor = { x: [12.0, 13.8], z: [-9.74, -8.02] };
export const hangingRooms = [
  { id: "birdRoom", name: "飞鸟音乐屋", z: [-18.9, -14.3], color: "#aecfbe", direction: -1 },
  { id: "lanternRoom", name: "彩窗灯影屋", z: [-3.5, 1.1], color: "#e1b2bd", direction: 1 },
];
export const upstairsSpots = [
  { id: "bedroomLamp", name: "二楼卧室", p: [13.92, -9.5], icon: "moon-star", action: "切换床头灯" },
  { id: "birdRoom", name: "飞鸟音乐屋", p: [12.9, -16.33], icon: "music-2", action: "转动飞鸟音乐盒" },
  { id: "lanternRoom", name: "彩窗灯影屋", p: [12.9, -1.49], icon: "sparkles", action: "转动彩窗灯" },
];
const hangingX = [10.65, 15.15];
export { hangingX };

function between(n, limits, margin) {
  return n > limits[0] + margin && n < limits[1] - margin;
}

export function loftSpace(x, z, y, margin) {
  if (y < landingHeight - .04 || y > landingHeight + 2.92 - margin) return false;
  if (between(x, [9.60, 10.62], margin) && between(z, loftDoor.z, margin)) return true;
  if (between(x, loft.x, margin) && between(z, loft.z, margin)) return true;
  for (const room of hangingRooms) {
    const bridge = room.direction < 0 ? [room.z[1], loft.z[0]] : [loft.z[1], room.z[0]];
    if (between(x, loftDoor.x, margin) && between(z, [bridge[0] - .48, bridge[1] + .48], margin)) return true;
    if (between(x, hangingX, margin) && between(z, room.z, margin)) return true;
  }
  return false;
}
