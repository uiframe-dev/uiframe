/* UIFrame. MIT licence. */
// Maths shared by every chart in the kit. Pure functions only: no React, no DOM.

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

export function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

/** Smallest and largest finite value. [0, 0] when there are none. */
export function extent(values: Iterable<number>): [number, number] {
  let low = Infinity, high = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return low > high ? [0, 0] : [low, high];
}

/** Maps a domain onto a range. A flat domain lands in the middle of the range. */
export function linear([d0, d1]: readonly [number, number], [r0, r1]: readonly [number, number]) {
  const span = d1 - d0;
  return (value: number) => (span === 0 ? (r0 + r1) / 2 : r0 + ((value - d0) / span) * (r1 - r0));
}

/** Round axis values covering [low, high] in about `count` steps. The first and last tick enclose the data. */
export function niceTicks(low: number, high: number, count = 4): number[] {
  if (low === high) { high = low === 0 ? 1 : Math.max(low, 0); low = Math.min(low, 0); }
  const rough = (high - low) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const ratio = rough / power;
  const step = (ratio > 5 ? 10 : ratio > 2.5 ? 5 : ratio > 2 ? 2.5 : ratio > 1 ? 2 : 1) * power;
  const first = Math.floor(low / step + 1e-9), last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/** Stretches or shrinks a series to `length` points by linear interpolation. */
export function resample(values: readonly number[], length: number): number[] {
  if (values.length === length) return values.slice();
  if (values.length === 0) return new Array<number>(length).fill(0);
  if (values.length === 1 || length === 1) return new Array<number>(length).fill(values[values.length - 1]);
  return Array.from({ length }, (_, i) => {
    const at = (i / (length - 1)) * (values.length - 1), base = Math.min(values.length - 2, Math.floor(at));
    return mix(values[base], values[base + 1], at - base);
  });
}

const n = (value: number) => (Math.round(value * 100) / 100).toString();

/** Path through the points with straight segments. `lead` is the first command, "L" to continue a path. */
export function straightPath(points: readonly Point[], lead: "M" | "L" = "M"): string {
  return points.map((point, i) => (i ? "L" : lead) + n(point.x) + " " + n(point.y)).join("");
}

/** Path through the points with monotone cubics (Fritsch and Carlson), so the curve never swings past the data. */
export function smoothPath(points: readonly Point[], lead: "M" | "L" = "M"): string {
  const count = points.length;
  if (count < 3) return straightPath(points, lead);
  const slope: number[] = [], tangent: number[] = [];
  for (let i = 0; i < count - 1; i++) slope.push((points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x || 1e-6));
  tangent.push(slope[0]);
  for (let i = 1; i < count - 1; i++) {
    const a = slope[i - 1], b = slope[i];
    if (a * b <= 0) { tangent.push(0); continue; }
    // A harmonic mean weighted by the neighbouring gaps keeps the tangent inside the monotone region.
    const before = points[i].x - points[i - 1].x, after = points[i + 1].x - points[i].x;
    const w1 = 2 * after + before, w2 = after + 2 * before;
    tangent.push((w1 + w2) / (w1 / a + w2 / b));
  }
  tangent.push(slope[count - 2]);
  let path = lead + n(points[0].x) + " " + n(points[0].y);
  for (let i = 0; i < count - 1; i++) {
    const a = points[i], b = points[i + 1], third = (b.x - a.x) / 3;
    path += `C${n(a.x + third)} ${n(a.y + tangent[i] * third)} ${n(b.x - third)} ${n(b.y - tangent[i + 1] * third)} ${n(b.x)} ${n(b.y)}`;
  }
  return path;
}

/** Closed shape between an upper and a lower edge that share their x positions. */
export function bandPath(upper: readonly Point[], lower: readonly Point[], smooth = true): string {
  if (!upper.length) return "";
  const draw = smooth ? smoothPath : straightPath;
  return draw(upper) + draw(lower.slice().reverse(), "L") + "Z";
}

/** Column with its far end rounded: the top for positive values, the bottom for negative ones. */
export function columnPath(x: number, width: number, base: number, end: number, radius: number): string {
  const size = Math.abs(end - base), r = Math.min(radius, width / 2, size), way = end < base ? 1 : -1;
  return `M${n(x)} ${n(base)}V${n(end + r * way)}Q${n(x)} ${n(end)} ${n(x + r)} ${n(end)}H${n(x + width - r)}` +
    `Q${n(x + width)} ${n(end)} ${n(x + width)} ${n(end + r * way)}V${n(base)}Z`;
}

/** A point on a circle. Angles are in turns, clockwise from twelve o'clock. */
export function onCircle(cx: number, cy: number, radius: number, turn: number): Point {
  const angle = (turn - .25) * Math.PI * 2;
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

/** Open arc for stroking, from one turn to another. */
export function arcPath(cx: number, cy: number, radius: number, from: number, to: number): string {
  const end = Math.min(to, from + .9999), a = onCircle(cx, cy, radius, from), b = onCircle(cx, cy, radius, end);
  return `M${n(a.x)} ${n(a.y)}A${n(radius)} ${n(radius)} 0 ${end - from > .5 ? 1 : 0} 1 ${n(b.x)} ${n(b.y)}`;
}

/** Ring segment for filling. `inset` pulls every edge inward by that many pixels, so neighbours keep an even gap. */
export function ringPath(cx: number, cy: number, inner: number, outer: number, from: number, to: number, inset = 0): string {
  const r0 = inner + inset, r1 = outer - inset;
  const full = to - from > .9999;
  const outerPad = full ? 0 : inset / (Math.PI * 2 * r1), innerPad = full ? 0 : inset / (Math.PI * 2 * r0);
  if (to - from <= outerPad * 2) return "";
  if (full) {
    const ring = (r: number) => `M${n(cx)} ${n(cy - r)}A${n(r)} ${n(r)} 0 1 1 ${n(cx - .01)} ${n(cy - r)}Z`;
    return ring(r1) + ring(r0);
  }
  const middle = (from + to) / 2;
  const i0 = Math.min(from + innerPad, middle), i1 = Math.max(to - innerPad, middle);
  const a = onCircle(cx, cy, r1, from + outerPad), b = onCircle(cx, cy, r1, to - outerPad);
  const c = onCircle(cx, cy, r0, i1), d = onCircle(cx, cy, r0, i0);
  return `M${n(a.x)} ${n(a.y)}A${n(r1)} ${n(r1)} 0 ${to - from - outerPad * 2 > .5 ? 1 : 0} 1 ${n(b.x)} ${n(b.y)}` +
    `L${n(c.x)} ${n(c.y)}A${n(r0)} ${n(r0)} 0 ${i1 - i0 > .5 ? 1 : 0} 0 ${n(d.x)} ${n(d.y)}Z`;
}

export type StackOffset = "zero" | "silhouette" | "wiggle";

/** Stacks layers (outer index: layer, bottom first; inner index: point). Returns [lower, upper] per layer and point. */
export function stackLayers(layers: readonly (readonly number[])[], offset: StackOffset = "zero"): [number, number][][] {
  const count = layers[0]?.length ?? 0;
  const base = new Array<number>(count).fill(0);
  if (offset === "silhouette") {
    for (let i = 0; i < count; i++) base[i] = -sum(layers.map(layer => layer[i])) / 2;
  } else if (offset === "wiggle") {
    // Byron and Wattenberg: pick the baseline that keeps the weighted slope of every layer lowest.
    for (let i = 1; i < count; i++) {
      let total = 0, weighted = 0, below = 0;
      for (const layer of layers) {
        const change = layer[i] - layer[i - 1];
        total += layer[i];
        weighted += (below + change / 2) * layer[i];
        below += change;
      }
      base[i] = base[i - 1] - (total ? weighted / total : 0);
    }
  }
  const running = base.slice();
  return layers.map(layer => layer.map((value, i) => {
    const low = running[i];
    running[i] = low + value;
    return [low, running[i]] as [number, number];
  }));
}

/** Squarified treemap (Bruls, Huizing and van Wijk): fills the box with areas in proportion, each close to square. */
export function squarify(values: readonly number[], box: Box): Box[] {
  const out: Box[] = values.map(() => ({ x: box.x, y: box.y, width: 0, height: 0 }));
  const order = values.map((_, i) => i).filter(i => values[i] > 0).sort((a, b) => values[b] - values[a]);
  const total = sum(order.map(i => values[i]));
  if (!total || box.width <= 0 || box.height <= 0) return out;
  const unit = (box.width * box.height) / total;
  let { x, y, width, height } = box;
  let at = 0;
  const worst = (areas: number[], side: number) => {
    const all = sum(areas), square = side * side;
    return Math.max((square * Math.max(...areas)) / (all * all), (all * all) / (square * Math.min(...areas)));
  };
  while (at < order.length) {
    const side = Math.max(1e-6, Math.min(width, height)), row = [values[order[at]] * unit];
    let next = at + 1;
    while (next < order.length) {
      const grown = [...row, values[order[next]] * unit];
      if (worst(grown, side) > worst(row, side)) break;
      row.push(grown[grown.length - 1]);
      next++;
    }
    const depth = sum(row) / side, upright = width >= height;
    let along = upright ? y : x;
    row.forEach((area, i) => {
      const length = area / depth;
      out[order[at + i]] = upright
        ? { x, y: along, width: depth, height: length }
        : { x: along, y, width: length, height: depth };
      along += length;
    });
    if (upright) { x += depth; width -= depth; } else { y += depth; height -= depth; }
    at = next;
  }
  return out;
}

/** Quantile of an ascending list, with linear interpolation. */
export function quantile(sorted: readonly number[], q: number): number {
  if (!sorted.length) return 0;
  const at = (sorted.length - 1) * q, base = Math.floor(at);
  return mix(sorted[base], sorted[Math.min(sorted.length - 1, base + 1)], at - base);
}

/** Silverman's rule of thumb: a smoothing width that suits the spread and size of the sample. */
export function silverman(sorted: readonly number[]): number {
  const count = sorted.length;
  if (count < 2) return 1;
  const mean = sum(sorted) / count;
  const deviation = Math.sqrt(sum(sorted.map(value => (value - mean) ** 2)) / (count - 1));
  const middle = (quantile(sorted, .75) - quantile(sorted, .25)) / 1.34;
  return (.9 * (Math.min(deviation, middle || deviation) || 1)) / count ** .2;
}

/** Gaussian kernel density of the sample at `count` even steps across the domain. */
export function density(values: readonly number[], [low, high]: readonly [number, number], bandwidth: number, count = 80): number[] {
  if (!values.length) return new Array<number>(count).fill(0);
  const scale = 1 / (values.length * bandwidth * Math.sqrt(2 * Math.PI));
  return Array.from({ length: count }, (_, i) => {
    const at = mix(low, high, i / (count - 1));
    let total = 0;
    for (const value of values) total += Math.exp(-.5 * ((at - value) / bandwidth) ** 2);
    return total * scale;
  });
}

/** Splits `cells` whole units between values by largest remainder, so the parts always add up. */
export function apportion(values: readonly number[], cells: number): number[] {
  const total = sum(values);
  if (!total) return values.map(() => 0);
  const exact = values.map(value => (value / total) * cells), whole = exact.map(Math.floor);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - whole[b] - (exact[a] - whole[a]));
  for (let i = 0, left = cells - sum(whole); i < left; i++) whole[order[i]]++;
  return whole;
}

/** Moves label centres apart until none are closer than `gap`, staying between `low` and `high` and near their targets. */
export function spreadLabels(targets: readonly number[], gap: number, low: number, high: number): number[] {
  const order = targets.map((_, i) => i).sort((a, b) => targets[a] - targets[b]);
  const room = Math.min(gap, order.length > 1 ? (high - low) / (order.length - 1) : gap);
  // Overlapping labels merge into blocks, and each block sits centred on its members.
  const blocks: { items: number[]; start: number }[] = [];
  const place = (items: number[]) => {
    const wanted = sum(items.map((item, i) => targets[item] - i * room)) / items.length;
    return clamp(wanted, low, Math.max(low, high - (items.length - 1) * room));
  };
  for (const index of order) {
    let block = { items: [index], start: place([index]) };
    while (blocks.length) {
      const last = blocks[blocks.length - 1];
      if (last.start + last.items.length * room <= block.start + 1e-6) break;
      blocks.pop();
      const items = [...last.items, ...block.items];
      block = { items, start: place(items) };
    }
    blocks.push(block);
  }
  const out = targets.slice();
  for (const block of blocks) block.items.forEach((item, i) => { out[item] = block.start + i * room; });
  return out;
}

/** Index of the entry closest to `value` in an ascending list. */
export function nearest(sorted: readonly number[], value: number): number {
  let low = 0, high = sorted.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle] < value) low = middle + 1; else high = middle;
  }
  return low > 0 && value - sorted[low - 1] <= sorted[low] - value ? low - 1 : low;
}

/** Picks the axis labels that fit side by side, counted back from the newest so the latest always shows.
 *  Labels near an edge slide inward instead of spilling out. */
export function thinLabels(labels: readonly { key: string; text?: string; at: number }[], width: number, gap = 18) {
  const kept: { key: string; text: string; x: number }[] = [];
  let free = Infinity;
  for (let i = labels.length - 1; i >= 0; i--) {
    const { key, text, at } = labels[i];
    if (!text) continue;
    const half = text.length * 3.3, x = clamp(at, half, Math.max(half, width - half));
    if (x + half > free) continue;
    free = x - half - gap;
    kept.push({ key, text, x });
  }
  return kept;
}

export const DAY = 86_400_000;

const zones = new Map<string, Intl.DateTimeFormat>();

/** How far the clocks of a time zone are ahead of UTC at a moment, in milliseconds. */
export function zoneOffset(time: number, timeZone: string): number {
  if (timeZone === "UTC") return 0;
  let format = zones.get(timeZone);
  if (!format) zones.set(timeZone, format = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric"
  }));
  const part = Object.fromEntries(format.formatToParts(time).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second) - Math.floor(time / 1000) * 1000;
}

/** Calendar steps between two times, no more than `count` of them, with the unit they fall on. Days start at midnight in the time zone. */
export function dateTicks(from: number, to: number, count: number, timeZone = "UTC"): { ticks: number[]; unit: "day" | "month" | "year" } {
  const { ticks, unit } = wallTicks(from + zoneOffset(from, timeZone), to + zoneOffset(to, timeZone), count);
  // Asking for the offset twice lands on the right side of a clock change.
  return { ticks: ticks.map(wall => wall - zoneOffset(wall - zoneOffset(wall, timeZone), timeZone)), unit };
}

function wallTicks(low: number, high: number, count: number): { ticks: number[]; unit: "day" | "month" | "year" } {
  const days = (high - low) / DAY, most = Math.max(1, count);
  const step = [1, 2, 7, 14].find(size => days / size <= most);
  if (step) {
    // Weekly steps land on Mondays (day 4 of the epoch was a Monday).
    const start = step >= 7 ? Math.ceil((low / DAY - 4) / 7) * 7 + 4 : Math.ceil(low / DAY);
    const ticks: number[] = [];
    for (let day = start; day * DAY <= high; day += step) ticks.push(day * DAY);
    return { ticks, unit: "day" };
  }
  const months = days / 30.4;
  const stride = [1, 2, 3, 4, 6].find(size => months / size <= most + .1) ?? 12 * Math.max(1, Math.ceil(months / 12 / most));
  const first = new Date(low), ticks: number[] = [];
  let month = Math.ceil((first.getUTCFullYear() * 12 + first.getUTCMonth()) / stride) * stride;
  for (; ; month += stride) {
    const time = Date.UTC(Math.floor(month / 12), month % 12, 1);
    if (time > high) break;
    if (time >= low) ticks.push(time);
  }
  return { ticks, unit: stride >= 12 ? "year" : "month" };
}

const formats = new Map<string, Intl.NumberFormat>();

/** Grouped number in the kit's locale, one decimal at most unless told otherwise. Formatters are cached. */
/** Below zero it writes a true minus, as wide as the plus and the digits. */
export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}, locale = "en-US"): string {
  const key = locale + JSON.stringify(options);
  let format = formats.get(key);
  if (!format) formats.set(key, format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, ...options }));
  return format.format(value).replace("-", "−");
}

/** Short form for axes: 1.2K, 3M. */
export const formatCompact = (value: number, locale?: string) => formatNumber(value, { notation: "compact" }, locale);

/** A share between 0 and 1 as a percentage. */
export const formatShare = (share: number, digits = 0) =>
  formatNumber(share, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Adds a unit after a value: "48 min", "12%", "°" and "%" hug the number. */
export function withUnit(text: string, unit = ""): string {
  if (!unit) return text;
  return /^[%°]/.test(unit) ? text + unit : text + " " + unit.trim();
}
