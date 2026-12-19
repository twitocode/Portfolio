<script lang="ts">
	// 8x8 Bayer ordered dithering matrix normalized to [0, 1)
	const BAYER_8X8 = [
		[0, 32, 8, 40, 2, 34, 10, 42],
		[48, 16, 56, 24, 50, 18, 58, 26],
		[12, 44, 4, 36, 14, 46, 6, 38],
		[60, 28, 52, 20, 62, 30, 54, 22],
		[3, 35, 11, 43, 1, 33, 9, 41],
		[51, 19, 59, 27, 49, 17, 57, 25],
		[15, 47, 7, 39, 13, 45, 5, 37],
		[63, 31, 55, 23, 61, 29, 53, 21]
	].map((row) => row.map((v) => (v + 0.5) / 64));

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
					const shaped = clamped * clamped * (3 - 2 * clamped);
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
			for (let i = 0; i < stars.length; i++) {
				const s = stars[i];
				const pulse = reducedMotion
					? 0.65
					: 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(timeSeconds * s.speed + s.phase));
				const alpha = s.peak * pulse;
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

		startLoop();
		window.addEventListener("resize", onResize);
		reducedMotionQuery.addEventListener("change", onMotionChange);

		return () => {
			stopLoop();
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
