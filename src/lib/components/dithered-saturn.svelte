<script lang="ts">
	import { prefersReducedMotion } from "#lib/animations.js";
	import framesUrl from "#lib/assets/saturn-frames.png";
	import { BAYER_8X8 } from "#lib/dither.js";
	import { gsap } from "gsap";

	let { class: className = "" }: { class?: string } = $props();

	// Sprite sheet pre-rendered from saturn.gif: 60 frames of 160×160 luminance, 10 per row
	const SRC = 160;
	const FRAME_COUNT = 60;
	const SHEET_COLS = 10;
	const FRAME_SECONDS = 0.02;

	// Geometry measured from the GIF, in frame units (0..1)
	const RING_X = 0.503;
	const RING_Y = 0.502;
	const TILT = (-20.9 * Math.PI) / 180;
	const COS_T = Math.cos(TILT);
	const SIN_T = Math.sin(TILT);
	const ASPECT = 0.27; // ring minor / major axis
	const SPHERE_X = 0.492;
	const SPHERE_Y = 0.495;
	const SPHERE_R = 0.183;

	// The canvas bleeds past the planet's box on every side so pulses aren't cut off square
	const PAD = 0.2;
	const SPAN = 1 + 2 * PAD;
	const EDGE_FADE = 0.12;

	// Privacy-hardened browsers (Brave, Helium, Firefox resistFingerprinting…) add a little random
	// noise to getImageData; without a floor it dithers into a grid of stray dots around the planet
	const NOISE_FLOOR = 12;

	const PLANET_GAIN = 1.5;
	const TRAIL_STEPS = 7;

	interface Moon {
		a: number; // orbit semi-major axis
		incline: number; // orbit minor / major axis (more open than the rings, so moons clear them)
		r: number; // moon radius
		speed: number; // rad / s
		angle: number;
	}

	interface Pulse {
		r: number;
		strength: number;
	}

	interface Blob {
		x: number;
		y: number;
		r: number;
		value: number;
		shaded: boolean;
		behind: boolean;
	}

	let canvas: HTMLCanvasElement;
	let pulse = () => {};

	function insideSphere(x: number, y: number) {
		const dx = x - SPHERE_X;
		const dy = y - SPHERE_Y;
		return dx * dx + dy * dy < SPHERE_R * SPHERE_R;
	}

	$effect(() => {
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const reducedMotion = prefersReducedMotion();
		const moons: Moon[] = [
			{ a: 0.4, incline: 0.42, r: 0.032, speed: 0.5, angle: 1.3 },
			{ a: 0.44, incline: 0.5, r: 0.02, speed: 0.34, angle: -1.4 },
			{ a: 0.47, incline: 0.36, r: 0.014, speed: 0.72, angle: 2.9 }
		];
		const pulses: Pulse[] = [];
		const motion = { boost: 1, flash: 1 };

		let frames: Uint8Array[] = [];
		let cssSize = 0;
		let n = 0;
		let cell = 0;
		let dot = 0;
		let field = new Float32Array(0);
		let srcStart = new Int16Array(0);
		let srcEnd = new Int16Array(0);
		let coord = new Float32Array(0); // cell center in frame units
		let edgeFade = new Float32Array(0);
		let frameClock = 0;
		let visible = true;
		let disposed = false;

		const low: number[] = [];
		const mid: number[] = [];
		const high: number[] = [];

		function resize() {
			// offsetWidth ignores the float tween's transform: only the layout size matters
			cssSize = canvas.offsetWidth;
			if (!cssSize) return;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.round(cssSize * dpr);
			canvas.height = Math.round(cssSize * dpr);
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

			n = Math.max(64, Math.min(Math.round(SRC * SPAN), Math.floor(cssSize / 2.4)));
			cell = cssSize / n;
			dot = Math.max(1, cell * 0.72);
			field = new Float32Array(n * n);
			srcStart = new Int16Array(n);
			srcEnd = new Int16Array(n);
			coord = new Float32Array(n);
			edgeFade = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				const start = Math.floor(((i / n) * SPAN - PAD) * SRC);
				const end = Math.floor((((i + 1) / n) * SPAN - PAD) * SRC);
				srcStart[i] = Math.max(0, start);
				srcEnd[i] = Math.min(SRC, Math.max(start + 1, end));
				coord[i] = ((i + 0.5) / n) * SPAN - PAD;
				const t = Math.min(1, Math.min(i + 0.5, n - i - 0.5) / n / EDGE_FADE);
				edgeFade[i] = t * t * (3 - 2 * t);
			}
		}

		function moonBlobs(): Blob[] {
			const blobs: Blob[] = [];
			const trailGap = 0.035 * (0.6 + 0.4 * Math.min(motion.boost, 5));

			for (const moon of moons) {
				for (let k = TRAIL_STEPS; k >= 0; k--) {
					const theta = moon.angle - k * trailGap;
					const sin = Math.sin(theta);
					const u = Math.cos(theta) * moon.a;
					const v = sin * moon.a * moon.incline;
					const depth = 1 + 0.18 * sin; // nearer side reads slightly larger
					const isMoon = k === 0;
					blobs.push({
						x: RING_X + u * COS_T - v * SIN_T,
						y: RING_Y + u * SIN_T + v * COS_T,
						r: isMoon ? moon.r * depth : Math.max(0.004, moon.r * 0.32 * depth),
						value: isMoon ? 1 : 0.7 * (1 - k / (TRAIL_STEPS + 1)),
						shaded: isMoon,
						behind: sin < 0
					});
				}
			}
			return blobs;
		}

		function draw() {
			if (!n || frames.length === 0) return;

			const frame = frames[Math.floor(frameClock / FRAME_SECONDS) % FRAME_COUNT];
			const gain = (PLANET_GAIN * motion.flash) / 255;

			// Planet + expanding pulse rings
			for (let r = 0; r < n; r++) {
				const y = coord[r];
				const y0 = srcStart[r];
				const y1 = srcEnd[r];
				for (let c = 0; c < n; c++) {
					const x0 = srcStart[c];
					const x1 = srcEnd[c];
					let value = 0;
					if (x1 > x0 && y1 > y0) {
						let sum = 0;
						for (let sy = y0; sy < y1; sy++) {
							const row = sy * SRC;
							for (let sx = x0; sx < x1; sx++) sum += frame[row + sx];
						}
						const lum = (sum / ((y1 - y0) * (x1 - x0))) * gain;
						value = lum > 1 ? 1 : lum ** 0.8;
					}

					if (pulses.length) {
						const x = coord[c];
						const dx = x - RING_X;
						const dy = y - RING_Y;
						const u = dx * COS_T + dy * SIN_T;
						const w = (-dx * SIN_T + dy * COS_T) / ASPECT;
						const rho = Math.sqrt(u * u + w * w);
						const hidden = w < 0 && insideSphere(x, y);
						if (!hidden) {
							const fade = edgeFade[r] * edgeFade[c];
							for (const p of pulses) {
								const d = (rho - p.r) / 0.028;
								const band = Math.exp(-d * d) * p.strength * fade;
								if (band > value) value = band;
							}
						}
					}

					field[r * n + c] = value;
				}
			}

			// Moons and their trails; the far side of each orbit slips behind the planet
			for (const blob of moonBlobs()) {
				const toCell = (v: number) => ((v + PAD) / SPAN) * n;
				const c0 = Math.max(0, Math.floor(toCell(blob.x - blob.r)));
				const c1 = Math.min(n - 1, Math.ceil(toCell(blob.x + blob.r)));
				const r0 = Math.max(0, Math.floor(toCell(blob.y - blob.r)));
				const r1 = Math.min(n - 1, Math.ceil(toCell(blob.y + blob.r)));
				for (let r = r0; r <= r1; r++) {
					const y = coord[r];
					for (let c = c0; c <= c1; c++) {
						const x = coord[c];
						const nx = (x - blob.x) / blob.r;
						const ny = (y - blob.y) / blob.r;
						const d2 = nx * nx + ny * ny;
						if (d2 > 1) continue;
						if (blob.behind && insideSphere(x, y)) continue;

						let value = blob.value;
						if (blob.shaded) {
							// Lit from the upper left, like the planet
							const nz = Math.sqrt(1 - d2);
							value = 0.35 + 0.65 * Math.max(0, -0.55 * nx - 0.5 * ny + 0.67 * nz);
						}
						const i = r * n + c;
						if (value > field[i]) field[i] = value;
					}
				}
			}

			low.length = 0;
			mid.length = 0;
			high.length = 0;
			for (let r = 0; r < n; r++) {
				const bayerRow = BAYER_8X8[r & 7];
				for (let c = 0; c < n; c++) {
					const value = field[r * n + c];
					if (value <= bayerRow[c & 7]) continue;
					const bucket = value > 0.72 ? high : value > 0.42 ? mid : low;
					bucket.push(c * cell, r * cell);
				}
			}

			ctx!.clearRect(0, 0, cssSize, cssSize);
			const passes: [number[], string][] = [
				[low, "#7683d6"],
				[mid, "#a9b4eb"],
				[high, "#e0e6ff"]
			];
			for (const [points, color] of passes) {
				ctx!.fillStyle = color;
				for (let i = 0; i < points.length; i += 2) {
					ctx!.fillRect(points[i], points[i + 1], dot, dot);
				}
			}
		}

		function tick(_time: number, deltaMs: number) {
			if (!visible || document.hidden) return;
			const dt = Math.min(deltaMs, 100) / 1000;
			frameClock += dt;
			for (const moon of moons) moon.angle += moon.speed * motion.boost * dt;
			draw();
		}

		pulse = () => {
			if (reducedMotion) return;

			for (const [delay, strength] of [
				[0, 1],
				[0.14, 0.6]
			]) {
				const p: Pulse = { r: SPHERE_R, strength };
				pulses.push(p);
				gsap.to(p, { r: 0.74, duration: 1.3, delay, ease: "power2.out" });
				gsap.to(p, {
					strength: 0,
					duration: 1.3,
					delay,
					ease: "power1.in",
					onComplete: () => {
						pulses.splice(pulses.indexOf(p), 1);
					}
				});
			}

			gsap.fromTo(motion, { flash: 1.45 }, { flash: 1, duration: 0.5, ease: "power2.out" });
			gsap
				.timeline()
				.to(motion, { boost: 7, duration: 0.1, ease: "power2.out" })
				.to(motion, { boost: 1, duration: 1.4, ease: "power3.out" });
		};

		const resizeObserver = new ResizeObserver(() => {
			resize();
			draw();
		});
		resizeObserver.observe(canvas);

		const intersectionObserver = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
		});
		intersectionObserver.observe(canvas);

		const sheet = new Image();
		sheet.src = framesUrl;
		sheet
			.decode()
			.then(() => {
				if (disposed) return;
				const scratch = document.createElement("canvas");
				scratch.width = sheet.naturalWidth;
				scratch.height = sheet.naturalHeight;
				const scratchCtx = scratch.getContext("2d", { willReadFrequently: true });
				if (!scratchCtx) return;
				scratchCtx.drawImage(sheet, 0, 0);

				frames = Array.from({ length: FRAME_COUNT }, (_, f) => {
					const { data } = scratchCtx.getImageData(
						(f % SHEET_COLS) * SRC,
						Math.floor(f / SHEET_COLS) * SRC,
						SRC,
						SRC
					);
					const lum = new Uint8Array(SRC * SRC);
					const scale = 255 / (255 - NOISE_FLOOR);
					for (let i = 0; i < lum.length; i++) {
						const v = data[i * 4] - NOISE_FLOOR;
						lum[i] = v > 0 ? Math.round(v * scale) : 0;
					}
					return lum;
				});

				resize();
				draw();
				if (!reducedMotion) gsap.ticker.add(tick);
			})
			.catch(() => {});

		return () => {
			disposed = true;
			gsap.ticker.remove(tick);
			gsap.killTweensOf(motion);
			pulses.forEach((p) => gsap.killTweensOf(p));
			resizeObserver.disconnect();
			intersectionObserver.disconnect();
			pulse = () => {};
		};
	});
</script>

<button
	type="button"
	onclick={() => pulse()}
	aria-label="Saturn — click to send a pulse"
	class="relative block cursor-pointer rounded-lg border-0 bg-transparent p-0 {className}"
>
	<canvas
		bind:this={canvas}
		aria-hidden="true"
		class="pointer-events-none absolute"
		style:left="{-PAD * 100}%"
		style:top="{-PAD * 100}%"
		style:width="{SPAN * 100}%"
		style:height="{SPAN * 100}%"
	></canvas>
</button>
