<script lang="ts">
	import { prefersReducedMotion } from "#lib/animations.js";
	import {
		BACKGROUND,
		centredName,
		clamp01,
		clearName,
		createGather,
		createNameArt,
		createReveal,
		headerName,
		lerp,
		type Placement,
		type Stage
	} from "#lib/intro-stage.js";
	import { gsap } from "gsap";

	const WRITE_SECONDS = 1.6;
	const DOT_SECONDS = 0.4;
	const HOLD_SECONDS = 0.2;
	const EXIT_SECONDS = 1;

	// Plain refs on purpose: as state, unmounting the cover would re-run the effect below
	// svelte-ignore non_reactive_update
	let root: HTMLDivElement;
	// svelte-ignore non_reactive_update
	let coverCanvas: HTMLCanvasElement;
	// svelte-ignore non_reactive_update
	let inkCanvas: HTMLCanvasElement;
	let done = $state(false);

	$effect(() => {
		const cover = coverCanvas.getContext("2d");
		const ink = inkCanvas.getContext("2d");
		// Hidden already means the CSS failsafe fired: the page is on show, so don't cover it again
		const skipIntro = prefersReducedMotion() || getComputedStyle(root).visibility === "hidden";
		if (!cover || !ink || skipIntro) {
			done = true;
			return;
		}

		const width = window.innerWidth;
		const height = window.innerHeight;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		for (const ctx of [cover, ink]) {
			ctx.canvas.width = Math.round(width * dpr);
			ctx.canvas.height = Math.round(height * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		cover.fillStyle = BACKGROUND;
		cover.fillRect(0, 0, width, height);
		root.style.background = "none";
		root.style.animation = "none";

		const stage: Stage = { cover, ink, width, height, name: centredName(width, height) };
		const { name } = stage;
		const art = createNameArt();
		const gather = createGather(stage);
		const reveal = createReveal(stage, (y, t) => (1 - y / height) * 0.62 + t * 0.38);

		let header: { el: HTMLElement; at: Placement } | null = null;
		const showHeader = () => header?.el.style.removeProperty("visibility");

		const written = { p: 0 };
		const dots = art.dotCues.map(() => ({ landed: 0 }));
		const flight = { p: 0 };

		function drawWriting() {
			gather(written.p);
			clearName(stage);
			art.draw(
				cover!,
				name,
				written.p,
				dots.map((dot) => dot.landed)
			);
		}

		function startFlight() {
			root.style.pointerEvents = "none";
			// Hand the name over from the cover to the layer above it, and stand in for the real one
			clearName(stage);
			header = headerName();
			if (header) header.el.style.visibility = "hidden";
		}

		// The name flies up into the header, pulling the cover up behind it
		const inOut = gsap.parseEase("power2.inOut");
		const out = gsap.parseEase("power2.out");
		function drawFlight() {
			const to = header?.at ?? name;
			const t = inOut(clamp01(flight.p / 0.85));
			ink!.clearRect(0, 0, width, height);
			// Height leads slightly, which bends the path into an arc
			art.draw(ink!, {
				x: lerp(name.x, to.x, t),
				y: lerp(name.y, to.y, out(t)),
				scale: lerp(name.scale, to.scale, t)
			});
			reveal(clamp01((flight.p - 0.12) / 0.88));
		}

		const timeline = gsap.timeline({
			onComplete: () => {
				showHeader();
				done = true;
			}
		});
		timeline.to(written, {
			p: 1,
			duration: WRITE_SECONDS,
			ease: "sine.inOut",
			onUpdate: drawWriting
		});
		// Each dot drops in as the pen starts its letter, so both arrive together. The acos undoes
		// the sine.inOut above to turn "how much is written" back into a time
		art.dotCues.forEach((cue, i) => {
			timeline.to(
				dots[i],
				{ landed: 1, duration: DOT_SECONDS, ease: "back.out(2.2)", onUpdate: drawWriting },
				(Math.acos(1 - 2 * cue) / Math.PI) * WRITE_SECONDS
			);
		});
		timeline
			.addLabel("exit", `+=${HOLD_SECONDS}`)
			.call(startFlight, undefined, "exit")
			.to(flight, { p: 1, duration: EXIT_SECONDS, ease: "none", onUpdate: drawFlight }, "exit");

		// Any input skips straight to the exit
		const skip = () => {
			if (timeline.time() < timeline.labels.exit) timeline.seek("exit", false);
		};
		const events = ["pointerdown", "keydown", "wheel"] as const;
		for (const event of events) window.addEventListener(event, skip, { passive: true });

		return () => {
			timeline.kill();
			showHeader();
			for (const event of events) window.removeEventListener(event, skip);
		};
	});
</script>

{#if !done}
	<div
		bind:this={root}
		aria-hidden="true"
		class="intro bg-background fixed inset-0 z-50 motion-reduce:hidden"
	>
		<canvas bind:this={coverCanvas} class="absolute inset-0 h-full w-full"></canvas>
		<canvas bind:this={inkCanvas} class="absolute inset-0 h-full w-full"></canvas>
	</div>
{/if}

<style>
	/* If the script never runs, don't leave the site hidden behind the cover */
	.intro {
		animation: intro-failsafe 0s 6s forwards;
	}
	@keyframes intro-failsafe {
		to {
			visibility: hidden;
		}
	}
</style>
