<script lang="ts">
	import { BAYER_8X8 } from "#lib/dither.js";

	interface Star {
		x: number;
		y: number;
		phase: number;
		speed: number;
		cross: boolean;
		peak: number;
	}

	// Fast deterministic 3D lattice hash in [0, 1)
	function hash3(x: number, y: number, z: number): number {
		let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
		h = Math.imul(h ^ (h >>> 13), 1274126177);
		return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
	}

	function fade(t: number): number {
		return t * t * (3 - 2 * t);
	}

	function lerp(a: number, b: number, t: number): number {
		return a + (b - a) * t;
	}

	function valueNoise3D(x: number, y: number, z: number): number {
		const xi = Math.floor(x);
		const yi = Math.floor(y);
		const zi = Math.floor(z);
		const xf = fade(x - xi);
		const yf = fade(y - yi);
		const zf = fade(z - zi);

		const c000 = hash3(xi, yi, zi);
		const c100 = hash3(xi + 1, yi, zi);
		const c010 = hash3(xi, yi + 1, zi);
		const c110 = hash3(xi + 1, yi + 1, zi);
		const c001 = hash3(xi, yi, zi + 1);
		const c101 = hash3(xi + 1, yi, zi + 1);
		const c011 = hash3(xi, yi + 1, zi + 1);
		const c111 = hash3(xi + 1, yi + 1, zi + 1);

		const x00 = lerp(c000, c100, xf);
		const x10 = lerp(c010, c110, xf);
		const x01 = lerp(c001, c101, xf);
		const x11 = lerp(c011, c111, xf);

		const y0 = lerp(x00, x10, yf);
		const y1 = lerp(x01, x11, yf);

		return lerp(y0, y1, zf);
	}

	function fbm(x: number, y: number, z: number): number {
		return (
			valueNoise3D(x, y, z) * 0.62 +
			valueNoise3D(x * 2.07 + 11.3, y * 2.07 - 7.1, z * 1.45 + 3.7) * 0.28 +
			valueNoise3D(x * 4.19 - 5.2, y * 4.19 + 13.8, z * 1.9 - 2.1) * 0.1
		);
	}

	function generateStars(width: number, height: number): Star[] {
		const area = width * height;
		const crossCount = Math.max(10, Math.min(26, Math.round(area / 75000)));
		const dotCount = Math.max(24, Math.min(60, Math.round(area / 32000)));
		const stars: Star[] = [];

		for (let i = 0; i < crossCount; i++) {
			stars.push({
				x: hash3(i * 17, 13, 7) * width,
				y: hash3(i * 31, 29, 11) * height,
				phase: hash3(i * 53, 7, 19) * Math.PI * 2,
				speed: 0.45 + hash3(i * 71, 3, 23) * 0.85,
				cross: true,
				peak: 0.55 + hash3(i * 89, 17, 5) * 0.35
			});
		}

		for (let i = 0; i < dotCount; i++) {
			stars.push({
				x: hash3(i * 19 + 101, 41, 13) * width,
				y: hash3(i * 37 + 211, 59, 29) * height,
				phase: hash3(i * 61 + 307, 11, 31) * Math.PI * 2,
				speed: 0.35 + hash3(i * 83 + 401, 23, 37) * 0.75,
				cross: false,
				peak: 0.22 + hash3(i * 97 + 503, 19, 43) * 0.32
			});
		}

		return stars;
	}

	let canvas: HTMLCanvasElement;

	$effect(() => {
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
		let reducedMotion = reducedMotionQuery.matches;

		const CELL = 7;
		const DOT = 2;
		const FRAME_INTERVAL = 1000 / 24;

		let width = 0;
		let height = 0;
		let cols = 0;
		let rows = 0;
		let sampleCols = 0;
		let sampleRows = 0;
		let field = new Float32Array(0);
		let stars: Star[] = [];

		// Elements marked [data-dither-avoid] get a soft muted pocket so text stays legible.
		//   data-dither-avoid="(min-width: 768px)"  only applies while the media query matches
		//   data-dither-shape="box"                  tight rounded box (no pill caps, short fade)
		const PILL_PAD = 14;
		const PILL_FEATHER = 64;
		const BOX_PAD = 6;
		const BOX_RADIUS = 14;
		const BOX_FEATHER = 22;
		// Pockets mute the clouds instead of erasing them: 0 = fully cleared, 1 = untouched
		const AVOID_FLOOR = 0.3;
		let avoidMask: Float32Array | null = null; // combined zone + glyph mask used for drawing
		let zoneMask: Float32Array | null = null;
		let avoidKey = "";

		interface AvoidZone {
			rect: DOMRect;
			box: boolean;
		}

		function avoidZones(): AvoidZone[] {
			return Array.from(document.querySelectorAll<HTMLElement>("[data-dither-avoid]")).flatMap(
				(el) => {
					const media = el.dataset.ditherAvoid;
					if (media && !window.matchMedia(media).matches) return [];
					const rect = el.getBoundingClientRect();
					if (rect.width <= 0 || rect.height <= 0) return [];
					return [{ rect, box: el.dataset.ditherShape === "box" }];
				}
			);
		}

		/** Rebuilds the avoid mask when a marked element moves or resizes. Returns true if it changed. */
		function updateAvoidMask(zones: AvoidZone[]): boolean {
			const key =
				`${cols}x${rows}|` +
				zones
					.map(
						({ rect: r, box }) =>
							`${box ? "b" : "p"}${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`
					)
					.join(";");
			if (key === avoidKey) return false;
			avoidKey = key;

			if (zones.length === 0) {
				zoneMask = null;
				return true;
			}

			const mask = new Float32Array(cols * rows).fill(1);
			for (const { rect, box } of zones) {
				// Signed-distance rounded rect. A pill puts its round caps past the element's ends so
				// its corners stay clear; a box hugs the element so the clouds can come in at the sides.
				const pad = box ? BOX_PAD : PILL_PAD;
				const feather = box ? BOX_FEATHER : PILL_FEATHER;
				const radius = box ? BOX_RADIUS : rect.height / 2 + pad;
				const halfX = rect.width / 2 + (box ? pad : radius);
				const halfY = rect.height / 2 + pad;
				const cx = rect.left + rect.width / 2;
				const cy = rect.top + rect.height / 2;
				const innerX = halfX - radius;
				const innerY = halfY - radius;

				const c0 = Math.max(0, Math.floor((cx - halfX - feather) / CELL));
				const c1 = Math.min(cols - 1, Math.ceil((cx + halfX + feather) / CELL));
				const r0 = Math.max(0, Math.floor((cy - halfY - feather) / CELL));
				const r1 = Math.min(rows - 1, Math.ceil((cy + halfY + feather) / CELL));

				for (let r = r0; r <= r1; r++) {
					const qy = Math.abs(r * CELL + CELL / 2 - cy) - innerY;
					for (let c = c0; c <= c1; c++) {
						const qx = Math.abs(c * CELL + CELL / 2 - cx) - innerX;
						const ox = Math.max(qx, 0);
						const oy = Math.max(qy, 0);
						const outside = Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - radius;
						const t = Math.min(1, Math.max(0, outside / feather));
						const m = AVOID_FLOOR + (1 - AVOID_FLOOR) * t * t * (3 - 2 * t);
						const i = r * cols + c;
						if (m < mask[i]) mask[i] = m;
					}
				}
			}
			zoneMask = mask;
			return true;
		}

		// Letter-shaped pockets: everything marked [data-dither-ink] is drawn into a small
		// offscreen canvas (2×2 samples per cell), then a distance field around the strokes clears
		// the clouds right next to each glyph and fades them back in a little further out.
		const GLYPH_CLEAR = 6; // px fully cleared around strokes
		const GLYPH_FEATHER = 22; // px fade back to full clouds
		const glyphCanvas = document.createElement("canvas");
		const glyphCtx = glyphCanvas.getContext("2d", { willReadFrequently: true });
		let glyphMask: Float32Array | null = null;
		let glyphKey = "";

		function inkElements() {
			return Array.from(document.querySelectorAll<HTMLElement>("[data-dither-ink]")).filter(
				(el) => el.getClientRects().length > 0
			);
		}

		function updateGlyphMask(): boolean {
			const els = inkElements();
			const key =
				`${cols}x${rows}|` +
				els
					.map((el) => {
						const r = el.getBoundingClientRect();
						return `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}:${el.textContent}`;
					})
					.join(";");
			if (key === glyphKey) return false;
			glyphKey = key;

			if (!glyphCtx || els.length === 0 || !cols || !rows) {
				glyphMask = null;
				return true;
			}

			const sw = cols * 2;
			const sh = rows * 2;
			const scale = 2 / CELL;
			glyphCanvas.width = sw;
			glyphCanvas.height = sh;
			glyphCtx.setTransform(scale, 0, 0, scale, 0, 0);
			glyphCtx.clearRect(0, 0, width, height);
			glyphCtx.fillStyle = "#fff";
			glyphCtx.textBaseline = "alphabetic";

			const range = document.createRange();
			for (const el of els) {
				const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
				for (let node = walker.nextNode(); node; node = walker.nextNode()) {
					const text = node.textContent ?? "";
					if (!text.trim() || !node.parentElement) continue;
					range.selectNodeContents(node);
					const rects = Array.from(range.getClientRects()).filter((r) => r.width && r.height);
					if (rects.length === 0) continue;

					const style = getComputedStyle(node.parentElement);
					glyphCtx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
					if (rects.length > 1) {
						// Wrapped text: fall back to its line boxes
						for (const r of rects) glyphCtx.fillRect(r.left, r.top, r.width, r.height);
						continue;
					}
					// Centre the drawn run in its box; this also places transformed (spinning /
					// bobbing) glyphs correctly, since their box is the transformed bounds
					const r = rects[0];
					const m = glyphCtx.measureText(text);
					const asc = m.fontBoundingBoxAscent;
					const desc = m.fontBoundingBoxDescent;
					glyphCtx.fillText(
						text,
						r.left + (r.width - m.width) / 2,
						r.top + (r.height - (asc + desc)) / 2 + asc
					);
				}
				for (const icon of el.querySelectorAll("svg")) {
					const r = icon.getBoundingClientRect();
					if (r.width && r.height) glyphCtx.fillRect(r.left, r.top, r.width, r.height);
				}
			}

			// Cell coverage from the 2×2 samples
			const { data } = glyphCtx.getImageData(0, 0, sw, sh);
			const total = cols * rows;
			const dist = new Float32Array(total);
			const INF = 1e6;
			for (let r = 0; r < rows; r++) {
				for (let c = 0; c < cols; c++) {
					const sx = c * 2;
					const sy = r * 2;
					const a =
						data[(sy * sw + sx) * 4 + 3] +
						data[(sy * sw + sx + 1) * 4 + 3] +
						data[((sy + 1) * sw + sx) * 4 + 3] +
						data[((sy + 1) * sw + sx + 1) * 4 + 3];
					dist[r * cols + c] = a > 80 ? 0 : INF;
				}
			}

			// Two-pass chamfer distance transform (in cells)
			const D1 = 1;
			const D2 = Math.SQRT2;
			for (let r = 0; r < rows; r++) {
				for (let c = 0; c < cols; c++) {
					const i = r * cols + c;
					let d = dist[i];
					if (d === 0) continue;
					if (c > 0) d = Math.min(d, dist[i - 1] + D1);
					if (r > 0) {
						d = Math.min(d, dist[i - cols] + D1);
						if (c > 0) d = Math.min(d, dist[i - cols - 1] + D2);
						if (c < cols - 1) d = Math.min(d, dist[i - cols + 1] + D2);
					}
					dist[i] = d;
				}
			}
			for (let r = rows - 1; r >= 0; r--) {
				for (let c = cols - 1; c >= 0; c--) {
					const i = r * cols + c;
					let d = dist[i];
					if (d === 0) continue;
					if (c < cols - 1) d = Math.min(d, dist[i + 1] + D1);
					if (r < rows - 1) {
						d = Math.min(d, dist[i + cols] + D1);
						if (c < cols - 1) d = Math.min(d, dist[i + cols + 1] + D2);
						if (c > 0) d = Math.min(d, dist[i + cols - 1] + D2);
					}
					dist[i] = d;
				}
			}

			const mask = new Float32Array(total);
			for (let i = 0; i < total; i++) {
				const t = Math.min(1, Math.max(0, (dist[i] * CELL - GLYPH_CLEAR) / GLYPH_FEATHER));
				mask[i] = t * t * (3 - 2 * t);
			}
			glyphMask = mask;
			return true;
		}

		/** Refreshes zone + glyph masks and recombines them. Returns true if anything changed. */
		function refreshMasks(zones: AvoidZone[]): boolean {
			const zoneChanged = updateAvoidMask(zones);
			const glyphChanged = updateGlyphMask();
			if (!zoneChanged && !glyphChanged) return false;

			if (zoneMask && glyphMask) {
				const combined = new Float32Array(zoneMask.length);
				for (let i = 0; i < combined.length; i++) {
					combined[i] = Math.min(zoneMask[i], glyphMask[i]);
				}
				avoidMask = combined;
			} else {
				avoidMask = zoneMask ?? glyphMask;
			}
			return true;
		}

		// A few stars live *inside* the clear pockets so they read as open space, not a void.
		// They stay off anything marked [data-dither-ink] (the actual text / icons).
		const INK_MARGIN = 8;
		const POCKET_STAR_SPACING = 22;
		let pocketStars: Star[] = [];
		let inkRects: DOMRect[] = [];
		let pocketKey = "";

		function onInk(x: number, y: number) {
			return inkRects.some(
				(r) =>
					x > r.left - INK_MARGIN &&
					x < r.right + INK_MARGIN &&
					y > r.top - INK_MARGIN &&
					y < r.bottom + INK_MARGIN
			);
		}

		function updatePocketStars(zones: AvoidZone[]): boolean {
			const ink = Array.from(document.querySelectorAll<HTMLElement>("[data-dither-ink]"))
				.map((el) => el.getBoundingClientRect())
				.filter((r) => r.width > 0 && r.height > 0);
			const round = (r: DOMRect) =>
				`${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
			const key = `${zones.map((z) => round(z.rect)).join(";")}|${ink.map(round).join(";")}`;
			inkRects = ink;
			if (key === pocketKey) return false;
			pocketKey = key;

			const next: Star[] = [];
			zones.forEach(({ rect, box }, z) => {
				// Spread across the pocket, including its soft fade, in rect-relative positions so
				// the stars travel with the element instead of reshuffling
				const reach = box ? BOX_PAD + BOX_FEATHER * 0.6 : PILL_PAD + PILL_FEATHER * 0.5;
				const extraX = box ? reach : rect.height / 2 + reach;
				const left = rect.left - extraX;
				const top = rect.top - reach;
				const w = rect.width + extraX * 2;
				const h = rect.height + reach * 2;
				const target = Math.max(3, Math.min(9, Math.round((w * h) / 6500)));
				const placed: Star[] = [];

				for (let k = 0; k < 48 && placed.length < target; k++) {
					const x = left + hash3(z * 97 + k * 13, 7, 3) * w;
					const y = top + hash3(z * 53 + k * 29, 11, 5) * h;
					if (x < 0 || y < 0 || x > width || y > height || onInk(x, y)) continue;
					if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < POCKET_STAR_SPACING)) continue;
					const cross = hash3(z * 31 + k * 17, 19, 2) < 0.3;
					placed.push({
						x,
						y,
						phase: hash3(z * 61 + k * 7, 23, 9) * Math.PI * 2,
						speed: 0.4 + hash3(z * 71 + k * 3, 5, 13) * 0.8,
						cross,
						peak: cross
							? 0.5 + hash3(z * 11 + k, 3, 17) * 0.3
							: 0.28 + hash3(z * 13 + k, 29, 7) * 0.25
					});
				}
				next.push(...placed);
			});
			pocketStars = next;
			return true;
		}

		function avoidAt(x: number, y: number): number {
			if (!avoidMask) return 1;
			const c = Math.min(cols - 1, Math.max(0, Math.floor(x / CELL)));
			const r = Math.min(rows - 1, Math.max(0, Math.floor(y / CELL)));
			return avoidMask[r * cols + c];
		}

		// Three discrete tone buckets tinted gently to #7683D6 / #a9b4eb
		const bucketLow: number[] = [];
		const bucketMid: number[] = [];
		const bucketHigh: number[] = [];

		function resize() {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = window.innerWidth;
			height = window.innerHeight;
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

			cols = Math.ceil(width / CELL);
			rows = Math.ceil(height / CELL);
			sampleCols = Math.ceil(cols / 2) + 2;
			sampleRows = Math.ceil(rows / 2) + 2;
			field = new Float32Array(sampleCols * sampleRows);
			stars = generateStars(width, height);
		}

		function draw(timeSeconds: number) {
			const zones = avoidZones();
			refreshMasks(zones);
			updatePocketStars(zones);
			ctx!.clearRect(0, 0, width, height);

			const driftX = timeSeconds * 0.045;
			const driftY = -timeSeconds * 0.022;
			const morphZ = timeSeconds * 0.065;
			const scale = 0.026;

			// Sample FBM at half grid resolution for smooth clouds at low CPU cost
			for (let sy = 0; sy < sampleRows; sy++) {
				const ny = sy * 2 * scale + driftY;
				const rowOffset = sy * sampleCols;
				for (let sx = 0; sx < sampleCols; sx++) {
					const nx = sx * 2 * scale + driftX;
					// Slight domain warp for organic wispy nebula contours
					const warp = valueNoise3D(nx * 0.8 + 4.2, ny * 0.8 - 2.7, morphZ * 0.6) * 0.55;
					field[rowOffset + sx] = fbm(nx + warp, ny - warp * 0.6, morphZ);
				}
			}

			bucketLow.length = 0;
			bucketMid.length = 0;
			bucketHigh.length = 0;

			for (let r = 0; r < rows; r++) {
				const sy = r >> 1;
				const fy = (r & 1) * 0.5;
				const row0 = sy * sampleCols;
				const row1 = (sy + 1) * sampleCols;
				const bayerRow = BAYER_8X8[r & 7];
				const py = r * CELL;

				for (let c = 0; c < cols; c++) {
					const sx = c >> 1;
					const fx = (c & 1) * 0.5;

					const v00 = field[row0 + sx];
					const v10 = field[row0 + sx + 1];
					const v01 = field[row1 + sx];
					const v11 = field[row1 + sx + 1];

					const n = lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fy);

					// Sculpt sparse billowing clouds with open dark space between them
					const density = (n - 0.51) / 0.29;
					if (density <= 0) continue;

					const clamped = density > 1 ? 1 : density;
					let shaped = clamped * clamped * (3 - 2 * clamped);
					if (avoidMask) shaped *= avoidMask[r * cols + c];
					const threshold = bayerRow[c & 7];

					if (shaped > threshold) {
						const px = c * CELL;
						if (shaped > 0.72) {
							bucketHigh.push(px, py);
						} else if (shaped > 0.42) {
							bucketMid.push(px, py);
						} else {
							bucketLow.push(px, py);
						}
					}
				}
			}

			// Draw dither cloud buckets in subtle #7683D6-tinted monochrome
			ctx!.fillStyle = "rgba(118, 131, 214, 0.22)";
			for (let i = 0; i < bucketLow.length; i += 2) {
				ctx!.fillRect(bucketLow[i], bucketLow[i + 1], DOT, DOT);
			}

			ctx!.fillStyle = "rgba(154, 166, 232, 0.34)";
			for (let i = 0; i < bucketMid.length; i += 2) {
				ctx!.fillRect(bucketMid[i], bucketMid[i + 1], DOT, DOT);
			}

			ctx!.fillStyle = "rgba(196, 204, 246, 0.46)";
			for (let i = 0; i < bucketHigh.length; i += 2) {
				ctx!.fillRect(bucketHigh[i], bucketHigh[i + 1], DOT, DOT);
			}

			// Draw sparse twinkling pixel stars and 4-point cross sparkles
			for (const star of stars) {
				if (onInk(star.x, star.y)) continue;
				drawStar(star, timeSeconds, avoidAt(star.x, star.y));
			}
			for (const star of pocketStars) {
				drawStar(star, timeSeconds, 1);
			}
			if (!reducedMotion) drawMeteor(timeSeconds);
		}

		// Shooting star: a rare streak whose tail thins out through the same Bayer pattern as the
		// clouds, so it reads as part of the dither rather than a smooth glow
		const METEOR_PIXEL = 2;
		const METEOR_SPEED = 620; // px / s
		const METEOR_TAIL = 150; // px
		interface Meteor {
			x: number;
			y: number;
			dx: number;
			dy: number;
			start: number;
			duration: number;
		}
		let meteor: Meteor | null = null;
		let nextMeteorAt = 0;

		function scheduleMeteor(now: number, first = false) {
			nextMeteorAt = now + (first ? 5 + Math.random() * 7 : 18 + Math.random() * 22);
		}

		function spawnMeteor(now: number) {
			const rightward = Math.random() < 0.5;
			const angle = ((18 + Math.random() * 16) * Math.PI) / 180;
			const distance = (0.45 + Math.random() * 0.3) * Math.max(width, 600);
			meteor = {
				x: rightward ? Math.random() * width * 0.55 : width * (0.45 + Math.random() * 0.55),
				y: Math.random() * height * 0.4,
				dx: Math.cos(angle) * (rightward ? 1 : -1),
				dy: Math.sin(angle),
				start: now,
				duration: distance / METEOR_SPEED
			};
		}

		function drawMeteor(now: number) {
			if (!meteor) {
				if (nextMeteorAt === 0) scheduleMeteor(now, true);
				if (now >= nextMeteorAt) spawnMeteor(now);
				if (!meteor) return;
			}
			const m = meteor;
			const progress = (now - m.start) / m.duration;
			if (progress >= 1 || progress < 0) {
				meteor = null;
				scheduleMeteor(now);
				return;
			}

			// Grows in, burns out: the envelope thins the dither density, it never fades alpha
			const envelope = Math.min(1, progress / 0.15) * Math.min(1, (1 - progress) / 0.3);
			const travelled = progress * m.duration * METEOR_SPEED;
			const tail = Math.min(travelled, METEOR_TAIL);
			const headX = m.x + m.dx * travelled;
			const headY = m.y + m.dy * travelled;

			for (let d = 0; d <= tail; d += METEOR_PIXEL) {
				const x = headX - m.dx * d;
				const y = headY - m.dy * d;
				const px = Math.round(x / METEOR_PIXEL);
				const py = Math.round(y / METEOR_PIXEL);
				const strength = (1 - d / METEOR_TAIL) ** 1.6 * envelope * avoidAt(x, y);
				if (strength <= BAYER_8X8[py & 7][px & 7]) continue;
				ctx!.fillStyle = d < 8 ? "rgba(236, 240, 255, 0.95)" : "rgba(196, 204, 246, 0.8)";
				ctx!.fillRect(px * METEOR_PIXEL, py * METEOR_PIXEL, METEOR_PIXEL, METEOR_PIXEL);
			}
		}

		function drawStar(s: Star, timeSeconds: number, fade: number) {
			const pulse = reducedMotion
				? 0.65
				: 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(timeSeconds * s.speed + s.phase));
			const alpha = s.peak * pulse * fade;
			if (alpha < 0.01) return;
			const sx = Math.round(s.x);
			const sy = Math.round(s.y);

			if (s.cross) {
				const armAlpha = alpha * 0.48;
				ctx!.fillStyle = `rgba(169, 180, 235, ${armAlpha.toFixed(3)})`;
				ctx!.fillRect(sx - 2, sy, 2, 2);
				ctx!.fillRect(sx + 2, sy, 2, 2);
				ctx!.fillRect(sx, sy - 2, 2, 2);
				ctx!.fillRect(sx, sy + 2, 2, 2);

				ctx!.fillStyle = `rgba(224, 230, 255, ${alpha.toFixed(3)})`;
				ctx!.fillRect(sx, sy, 2, 2);
			} else {
				ctx!.fillStyle = `rgba(180, 190, 240, ${alpha.toFixed(3)})`;
				ctx!.fillRect(sx, sy, 1.5, 1.5);
			}
		}

		resize();
		draw(12);

		let rafId = 0;
		let lastFrame = 0;
		const startOffset = 12;

		function tick(now: number) {
			rafId = requestAnimationFrame(tick);
			if (document.visibilityState === "hidden") return;
			if (now - lastFrame < FRAME_INTERVAL) return;
			lastFrame = now;
			draw(startOffset + now * 0.001);
		}

		function startLoop() {
			if (!reducedMotion && !rafId) {
				rafId = requestAnimationFrame(tick);
			}
		}

		function stopLoop() {
			if (rafId) {
				cancelAnimationFrame(rafId);
				rafId = 0;
			}
		}

		function onResize() {
			resize();
			if (reducedMotion) draw(startOffset);
		}

		function onMotionChange(e: MediaQueryListEvent) {
			reducedMotion = e.matches;
			if (reducedMotion) {
				stopLoop();
				draw(startOffset);
			} else {
				startLoop();
			}
		}

		// With reduced motion there's no frame loop, so redraw only when a pocket moves
		const avoidPoll = window.setInterval(() => {
			if (!reducedMotion) return;
			const zones = avoidZones();
			const maskChanged = refreshMasks(zones);
			if (updatePocketStars(zones) || maskChanged) draw(startOffset);
		}, 400);

		// Glyph shapes depend on the web fonts: rebuild once they (re)load
		function onFontsLoaded() {
			glyphKey = "";
		}
		document.fonts?.ready.then(onFontsLoaded);
		document.fonts?.addEventListener("loadingdone", onFontsLoaded);

		startLoop();
		window.addEventListener("resize", onResize);
		reducedMotionQuery.addEventListener("change", onMotionChange);

		return () => {
			stopLoop();
			window.clearInterval(avoidPoll);
			document.fonts?.removeEventListener("loadingdone", onFontsLoaded);
			window.removeEventListener("resize", onResize);
			reducedMotionQuery.removeEventListener("change", onMotionChange);
		};
	});
</script>

<canvas
	bind:this={canvas}
	aria-hidden="true"
	class="pointer-events-none fixed inset-0 h-full w-full select-none"
></canvas>
