import { NAME_BOUNDS, NAME_DOTS, NAME_OUTLINE, NAME_STROKES } from "#lib/data/name-trace.js";
import { BAYER_8X8 } from "#lib/dither.js";

// Same grid and tones as dither-background, so the cover dissolves into matching dots
const CELL = 7;
const DOT = 2;
export const BACKGROUND = "#010104";
const INK = "#7683d6";
/** How far above its spot each dot starts, in font units */
const DOT_DROP = 150;
const TONES = ["rgb(118 131 214 / 0.3)", "rgb(154 166 232 / 0.42)", "rgb(196 204 246 / 0.55)"];

/** Where the name sits: screen position of its origin (start of the baseline) and px per font unit */
export interface Placement {
	x: number;
	y: number;
	scale: number;
}

interface Rect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface Stage {
	/** Opaque layer hiding the page; clearing parts of it reveals the site */
	cover: CanvasRenderingContext2D;
	/** Transparent layer above the cover, for things that outlive it */
	ink: CanvasRenderingContext2D;
	width: number;
	height: number;
	/** The name centred on screen */
	name: Placement;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const bayer = (col: number, row: number) => BAYER_8X8[row & 7][col & 7];

export function centredName(width: number, height: number): Placement {
	const scale = Math.min(720, width * 0.8) / NAME_BOUNDS.width;
	return {
		x: (width - NAME_BOUNDS.width * scale) / 2 - NAME_BOUNDS.x * scale,
		y: (height - NAME_BOUNDS.height * scale) / 2 - NAME_BOUNDS.y * scale,
		scale
	};
}

function nameRect({ x, y, scale }: Placement): Rect {
	return {
		left: x + NAME_BOUNDS.x * scale,
		top: y + NAME_BOUNDS.y * scale,
		width: NAME_BOUNDS.width * scale,
		height: NAME_BOUNDS.height * scale
	};
}

export type NameArt = ReturnType<typeof createNameArt>;

/** Prepares the letter shapes for drawing; browser only */
export function createNameArt() {
	const outline = new Path2D(NAME_OUTLINE);
	const dots = NAME_DOTS.map((dot) => ({ ...dot, path: new Path2D(dot.d) }));
	const strokes = NAME_STROKES.map(({ d, width }) => {
		const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
		el.setAttribute("d", d);
		return { path: new Path2D(d), length: el.getTotalLength(), width };
	});
	const total = strokes.reduce((sum, s) => sum + s.length, 0);

	return {
		/** How much of the name is written (0-1) when the pen starts on each dot's letter */
		dotCues: dots.map(
			({ stroke }) => strokes.slice(0, stroke).reduce((sum, s) => sum + s.length, 0) / total
		),

		/**
		 * Draws the letters written up to `progress` (0-1; 1 is the exact letterforms). `landed` is
		 * how far each dot has dropped into place: 0 is absent, 1 is settled, above 1 overshoots
		 */
		draw(ctx: CanvasRenderingContext2D, at: Placement, progress = 1, landed: number[] = []) {
			ctx.save();
			ctx.translate(at.x, at.y);
			ctx.scale(at.scale, at.scale);
			ctx.fillStyle = INK;
			dots.forEach(({ path, x, y }, i) => {
				const t = landed[i] ?? 1;
				if (t <= 0) return;
				ctx.save();
				ctx.translate(x, y - (1 - t) * DOT_DROP);
				ctx.scale(t, t);
				ctx.translate(-x, -y);
				ctx.fill(path);
				ctx.restore();
			});
			if (progress >= 1) {
				ctx.fill(outline);
			} else {
				ctx.clip(outline);
				ctx.strokeStyle = INK;
				ctx.lineCap = "round";
				ctx.lineJoin = "round";
				let remaining = progress * total;
				for (const stroke of strokes) {
					if (remaining <= 0) break;
					ctx.lineWidth = stroke.width;
					ctx.setLineDash([Math.min(remaining, stroke.length), stroke.length + 1]);
					ctx.stroke(stroke.path);
					remaining -= stroke.length;
				}
			}
			ctx.restore();
		}
	};
}

/** Blanks the cover where the name sits, with room for the dots dropping in from above */
export function clearName({ cover, name }: Stage) {
	const r = nameRect(name);
	const pad = 12;
	cover.fillStyle = BACKGROUND;
	cover.fillRect(r.left - pad, r.top - pad, r.width + pad * 2, r.height + pad * 2);
}

/** Where the site header shows the name, in the same terms as `centredName` */
export function headerName(): { el: HTMLElement; at: Placement } | null {
	const el = document.querySelector<HTMLElement>("[data-intro-name]");
	const rect = el?.getClientRects()[0];
	const ctx = document.createElement("canvas").getContext("2d");
	if (!el || !rect?.width || !ctx) return null;
	const style = getComputedStyle(el);
	ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	const m = ctx.measureText("toheeb eji");
	const ascent = m.fontBoundingBoxAscent;
	const content = ascent + m.fontBoundingBoxDescent;
	return {
		el,
		at: {
			x: rect.left,
			y: rect.top + (rect.height - content) / 2 + ascent,
			scale: parseFloat(style.fontSize) / 1000
		}
	};
}

const STEPS = 512;

/** Runs `apply` once per item as progress passes its time (0-1). Counting sort: no per-item objects */
function schedule(times: Float32Array, apply: (index: number) => void) {
	const starts = new Uint32Array(STEPS + 2);
	const step = (t: number) => Math.floor(clamp01(t) * STEPS);
	for (const t of times) starts[step(t) + 1]++;
	for (let i = 1; i < starts.length; i++) starts[i] += starts[i - 1];
	const order = new Uint32Array(times.length);
	const cursor = starts.slice();
	for (let i = 0; i < times.length; i++) order[cursor[step(times[i])]++] = i;

	let next = 0;
	return (progress: number) => {
		if (progress <= 0) return;
		const end = starts[step(progress) + 1];
		while (next < end) apply(order[next++]);
	};
}

/**
 * Opens the cover cell by cell. `at` gives each cell's opening time (0-1). Each
 * cell starts as a pinhole and widens in steps.
 */
export function createReveal(
	{ cover, width, height }: Stage,
	at: (y: number, threshold: number) => number
) {
	const cols = Math.ceil(width / CELL);
	const rows = Math.ceil(height / CELL);
	const sizes = [2, 4, CELL];
	const gap = 0.07;
	const n = sizes.length;
	const times = new Float32Array(cols * rows * n);
	const share = 1 - gap * (n - 1);
	for (let r = 0, i = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const t = clamp01(at((r + 0.5) * CELL, bayer(c, r))) * share;
			for (let k = 0; k < n; k++) times[i++] = t + k * gap;
		}
	}
	return schedule(times, (i) => {
		const size = sizes[i % n];
		const cell = Math.floor(i / n);
		const inset = Math.floor((CELL - size) / 2);
		cover.clearRect(
			(cell % cols) * CELL + inset,
			Math.floor(cell / cols) * CELL + inset,
			size,
			size
		);
	});
}

/** Dots that gather in from the screen edges, thinning out around the name */
export function createGather({ cover, width, height, name }: Stage) {
	const r = nameRect(name);
	const farthest = Math.hypot(r.left, r.top);
	const points: number[] = [];
	const tones: number[] = [];
	const times: number[] = [];
	for (let row = 0; row * CELL < height; row++) {
		for (let col = 0; col * CELL < width; col++) {
			const x = col * CELL;
			const y = row * CELL;
			const dx = Math.max(0, r.left - x, x - r.left - r.width);
			const dy = Math.max(0, r.top - y, y - r.top - r.height);
			const density = Math.max(0, (Math.hypot(dx, dy) - 28) / farthest) ** 1.3 * 0.8;
			const threshold = bayer(col, row);
			if (density <= threshold) continue;
			points.push(x, y);
			tones.push(density > 0.55 ? 2 : density > 0.3 ? 1 : 0);
			times.push(threshold / density);
		}
	}
	return schedule(Float32Array.from(times), (i) => {
		cover.fillStyle = TONES[tones[i]];
		cover.fillRect(points[i * 2], points[i * 2 + 1], DOT, DOT);
	});
}
