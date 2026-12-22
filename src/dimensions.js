import { Vector3 } from "three";

const elevation = { floor: 0.6, eaves: 12, ridge: 15.7179, cap: 15.9 };
const wallThickness = 0.23;
const clearHeight = elevation.eaves - elevation.floor;

export function setupDimensions(camera, length, width) {
  const key = document.getElementById("measureKey");
  const panel = document.getElementById("measurements");
  const overlay = document.getElementById("measureLines");
  const units = document.getElementById("measureUnits");
  const values = document.getElementById("measureValues");
  const point = new Vector3();
  let enabled = location.hash === "#dimensions";
  let feet = false;
  let view = 0;
  let lastLines = "";

  function format(distance) {
    const size = feet ? distance / 0.3048 : distance;
    return size.toFixed(2) + (feet ? " ft" : " m");
  }

  function updateValues() {
    key.setAttribute("aria-pressed", enabled);
    units.textContent = feet ? "ft" : "m";
    units.title = feet ? "Switch to metres" : "Switch to feet";
    const rows = [
      ["Outside", format(length) + " × " + format(width)],
      ["Inside", format(length - 2 * wallThickness) + " × " + format(width - 2 * wallThickness)],
      ["Floor to truss", format(clearHeight)],
      ["Ground to eaves", format(elevation.eaves)],
      ["Ground to ridge", format(elevation.ridge)],
      ["Ground to ridge cap", format(elevation.cap)],
    ];
    values.innerHTML = rows
      .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`)
      .join("");
  }

  function project(x, y, z) {
    point.set(x, y, z).project(camera);
    return { x: (1 + point.x) * innerWidth / 2, y: (1 - point.y) * innerHeight / 2 };
  }

  function dimension(start, end, offsetX, offsetY, distance) {
    const x = start.x + offsetX;
    const y = start.y + offsetY;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const span = Math.hypot(dx, dy);
    const text = format(distance);
    const size = text.length * 7 + 14;
    if (span < size + 5) return "";
    let angle = Math.atan2(dy, dx) * 180 / Math.PI;
    if (angle > 90) angle -= 180;
    if (angle < -90) angle += 180;
    const midX = x + dx / 2;
    const midY = y + dy / 2;
    const path = "M " + start.x + " " + start.y + " l " + offsetX + " " + offsetY +
      " l " + dx + " " + dy + " L " + end.x + " " + end.y;
    return `<g><path class="outline" d="${path}"/><path d="${path}"/>
      <circle cx="${x}" cy="${y}" r="3"/><circle cx="${x + dx}" cy="${y + dy}" r="3"/>
      <g transform="translate(${midX} ${midY}) rotate(${angle})">
      <rect x="${-size / 2}" y="-11" width="${size}" height="22" rx="6"/>
      <text y="4">${text}</text></g></g>`;
  }

  function render(selection) {
    view = selection;
    const available = [0, 1, 2, 3, 5].includes(view);
    if (key.hidden === available) key.hidden = available === false;
    const visible = enabled && available;
    if (panel.hidden === visible) panel.hidden = visible === false;
    if (visible === false) return;
    const axis = camera.matrixWorld.elements;
    const x = axis[8] >= 0 ? length : 0;
    const z = axis[10] >= 0 ? 0 : -width;
    const corner = project(x, 0, z);
    const side = project(length - x, 0, z);
    const end = project(x, 0, -width - z);
    const center = project(length / 2, 0, -width / 2);
    const gap = innerWidth < 700 ? 15 : 23;

    function edge(to, distance) {
      const dx = to.x - corner.x;
      const dy = to.y - corner.y;
      const span = Math.hypot(dx, dy);
      if (span < 1) return "";
      const cross = dy * (center.x - corner.x) - dx * (center.y - corner.y);
      const offset = (cross >= 0 ? gap : -gap) / span;
      return dimension(corner, to, -dy * offset, dx * offset, distance);
    }

    let lines = "";
    if (Math.abs(axis[8]) < 0.99) lines += edge(side, length);
    if (Math.abs(axis[10]) < 0.99) lines += edge(end, width);
    if ([0, 1, 2].includes(view)) {
      const roof = project(x, elevation.cap, -width / 2);
      const ground = project(x, 0, -width / 2);
      const sign = end.x >= side.x ? 1 : -1;
      if (Math.abs(axis[8]) > 0.99 && Math.abs(axis[10]) < 0.01) {
        const eaves = project(x, elevation.eaves, z);
        lines += dimension(corner, eaves, -sign * gap, 0, elevation.eaves);
      }
      const offset = end.x - ground.x + sign * gap;
      lines += dimension(ground, roof, offset, 0, elevation.cap);
    }
    if (lastLines === lines) return;
    lastLines = lines;
    overlay.innerHTML = lines;
  }

  function refresh() {
    updateValues();
    render(view);
  }

  window.addEventListener("hashchange", () => {
    enabled = location.hash === "#dimensions";
    refresh();
  });
  key.onclick = () => {
    enabled = enabled === false;
    refresh();
  };
  units.onclick = () => {
    feet = feet === false;
    refresh();
  };
  updateValues();
  return render;
}
