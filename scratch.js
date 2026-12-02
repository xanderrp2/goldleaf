import { items } from "./catalog.js";

const GRID = 36;
const BRUSH_RADIUS = 4.75;
const FOIL_SIZE = 144;
export const REVEAL_AT = 80;

export class ScratchCoverage {
  constructor(previous = []) {
    this.cells = new Set(previous.filter(value => Number.isInteger(value) && value >= 0 && value < GRID * GRID));
    this.last = null;
  }

  get percent() { return Math.floor(this.cells.size / (GRID * GRID) * 100); }
  lift() { this.last = null; }

  draw(x, y) {
    if (x < 0 || x >= 1 || y < 0 || y >= 1) {
      this.lift();
      return [];
    }
    const point = { x: x * GRID, y: y * GRID };
    const start = this.last ?? point;
    const distance = Math.hypot(point.x - start.x, point.y - start.y);
    const steps = Math.max(1, Math.ceil(distance / 1.25));
    const added = [];
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      this.stamp(
        start.x + (point.x - start.x) * fraction,
        start.y + (point.y - start.y) * fraction,
        added
      );
    }
    this.last = point;
    return added;
  }

  stamp(centerX, centerY, added) {
    for (let y = Math.max(0, Math.floor(centerY - BRUSH_RADIUS)); y < Math.min(GRID, centerY + BRUSH_RADIUS); y++) {
      for (let x = Math.max(0, Math.floor(centerX - BRUSH_RADIUS)); x < Math.min(GRID, centerX + BRUSH_RADIUS); x++) {
        if ((x + 0.5 - centerX) ** 2 + (y + 0.5 - centerY) ** 2 > BRUSH_RADIUS ** 2) continue;
        const cell = y * GRID + x;
        if (this.cells.has(cell)) continue;
        this.cells.add(cell);
        added.push(cell);
      }
    }
  }
}

function paintSprite(context, relic, size, ink = null) {
  const art = items[relic];
  if (!art) return;
  const width = art.pixels[0].length;
  const height = art.pixels.length;
  const scale = Math.max(1, Math.floor(size / Math.max(width, height)));
  const left = Math.floor((context.canvas.width - width * scale) / 2);
  const top = Math.floor((context.canvas.height - height * scale) / 2);
  art.pixels.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === ".") return;
      context.fillStyle = ink ?? art.palette[Number(pixel) - 1];
      context.fillRect(left + x * scale, top + y * scale, scale, scale);
    });
  });
}

const SPRITE_SIZE = 32;

export function drawSprite(canvas, relic) {
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  paintSprite(canvas.getContext("2d"), relic, SPRITE_SIZE);
}

export function paintFoil(canvas, silhouette, cells = []) {
  canvas.width = FOIL_SIZE;
  canvas.height = FOIL_SIZE;
  const context = canvas.getContext("2d");
  const size = FOIL_SIZE;
  const foil = context.createLinearGradient(0, 0, size * .85, size);
  foil.addColorStop(0, "#cecec4");
  foil.addColorStop(.29, "#dbdcd2");
  foil.addColorStop(.52, "#babbb0");
  foil.addColorStop(.72, "#cbcbbe");
  foil.addColorStop(1, "#babbb0");
  context.fillStyle = foil;
  context.fillRect(0, 0, size, size);
  for (let x = -size; x < size * 2; x += 18) {
    context.strokeStyle = x % 36 === 0 ? "#ffffff45" : "#ffffff24";
    context.lineWidth = x % 36 === 0 ? 2 : 1;
    context.beginPath();
    context.moveTo(x, size);
    context.lineTo(x + size, 0);
    context.stroke();
  }
  if (silhouette) {
    paintSprite(context, silhouette, SPRITE_SIZE * 3, "#52554c");
  } else {
    context.fillStyle = "#73776c";
    for (let offset = -1; offset < 2; offset++) {
      for (let step = 0; step < 7; step++) {
        context.fillRect(60 + offset * 13 + step * 3, 84 - step * 4, 3, 4);
      }
    }
  }
  eraseCells(canvas, cells);
}

function eraseCells(canvas, cells) {
  const context = canvas.getContext("2d");
  const cellSize = FOIL_SIZE / GRID;
  for (const cell of cells) {
    context.clearRect((cell % GRID) * cellSize, Math.floor(cell / GRID) * cellSize, cellSize, cellSize);
  }
}

function scatter(tile, point) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (tile.childElementCount > 36) return;
  for (let i = 0; i < 4; i++) {
    const flake = document.createElement("span");
    flake.className = "flake";
    flake.setAttribute("aria-hidden", "true");
    flake.style.cssText = [
      "--x:" + point.x * 100 + "%",
      "--y:" + point.y * 100 + "%",
      "--size:" + (2 + Math.round(Math.random() * 3)) + "px",
      "--dx:" + Math.round(Math.random() * 60 - 30) + "px",
      "--dy:" + (12 + Math.round(Math.random() * 50)) + "px",
      "--shade:" + ["#747970", "#c0c0b0", "#f5f1e3"][i % 3]
    ].join(";");
    flake.addEventListener("animationend", () => flake.remove(), { once: true });
    tile.append(flake);
  }
}

export function wireScratch(tile, canvas, { previous, lock, progress, store, reveal }) {
  const coverage = new ScratchCoverage(previous);
  let pointer = null;
  let start = null;
  let lastFlake = 0;
  let dragging = false;
  let finished = false;

  const pointAt = event => {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height };
  };

  const stroke = event => {
    const point = pointAt(event);
    const fresh = coverage.draw(point.x, point.y);
    if (!fresh.length) return;
    eraseCells(canvas, fresh);
    progress(coverage.percent);
    if (event.timeStamp - lastFlake > 28) {
      lastFlake = event.timeStamp;
      scatter(tile, point);
    }
    if (coverage.percent >= REVEAL_AT) {
      finished = true;
      reveal(false);
    }
  };

  tile.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer !== null || finished) return;
    pointer = event.pointerId;
    start = event;
    tile.setPointerCapture(pointer);
  });

  tile.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer || finished) return;
    if (!dragging) {
      if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 3) return;
      if (!lock()) return;
      dragging = true;
      tile.classList.add("scratching");
      stroke(start);
    }
    if (!finished) stroke(event);
  });

  const end = event => {
    if (event.pointerId !== pointer) return;
    if (dragging && !finished) store(coverage.cells);
    pointer = null;
    dragging = false;
    coverage.lift();
    tile.classList.remove("scratching");
  };

  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) tile.addEventListener(event, end);
  tile.addEventListener("click", event => {
    // Keyboard and accessibility activations use the same prize as a completed scratch.
    if (event.detail !== 0 || finished || !lock()) return;
    finished = true;
    reveal(true);
  });
}
