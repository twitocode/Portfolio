<script lang="ts" module>
	let hasWindowEntered = false;
	let prevSelected: string | undefined;
</script>

<script lang="ts">
	import {
		centerOriginOnInk,
		markInitialLoadComplete,
		prefersReducedMotion,
		scrambleText
	} from "#lib/animations.js";
	import DesktopSidebar from "#lib/components/desktop-sidebar.svelte";
	import DitherBackground from "#lib/components/dither-background.svelte";
	import IntroScreen from "#lib/components/intro-screen.svelte";
	import MobileSidebar from "#lib/components/mobile-sidebar.svelte";
	import { dev } from "$app/env";
	import { page } from "$app/state";
	import { inject, pageview } from "@vercel/analytics";
	import { gsap } from "gsap";
	import { slide } from "svelte/transition";
	import "../app.css";

	let { children, data } = $props();

	// @vercel/analytics/sveltekit imports $app/stores, which SvelteKit 3 removed
	inject({
		mode: dev ? "development" : "production",
		framework: "sveltekit",
		disableAutoTrack: true
	});

	$effect(() => {
		if (page.route.id) {
			pageview({ route: page.route.id, path: page.url.pathname });
		}
	});

	let pages = [
		"Home",
		"About",
		"Projects",
		"Experience",
		"Education",
		"Hackathons",
		"Skills",
		"Contact"
	];

	let transitionDuration = 400;
	let selected = $derived(page.url.pathname.split("/")[1] || "home");

	let headerShell: HTMLDivElement | undefined = $state();
	let navShell: HTMLDivElement | undefined = $state();
	let bodyShell: HTMLDivElement | undefined = $state();
	let sparkleEl: HTMLSpanElement | undefined = $state();
	let ringEl: HTMLSpanElement | undefined = $state();
	let flowerEl: HTMLSpanElement | undefined = $state();
	let twinkleEl: HTMLSpanElement | undefined = $state();
	let degreeEl: HTMLSpanElement | undefined = $state();
	let flowerSpin: gsap.core.Tween | undefined;
	let mobileTitle = $state("");

	// First-load window entrance (once) + subtle idle header charm animation
	$effect(() => {
		void data.url;
		if (prefersReducedMotion()) {
			hasWindowEntered = true;
			markInitialLoadComplete();
			return;
		}

		const ctx = gsap.context(() => {
			if (!hasWindowEntered && headerShell && bodyShell) {
				hasWindowEntered = true;
				markInitialLoadComplete();
				gsap.from([headerShell, navShell, bodyShell], {
					y: 14,
					opacity: 0,
					duration: 0.34,
					stagger: 0.06,
					ease: "power3.out",
					clearProps: "transform,opacity"
				});
			}

			// ⋆ turns slowly the opposite way to the flower
			if (sparkleEl) {
				gsap.to(sparkleEl, { rotation: "-=360", duration: 14, ease: "none", repeat: -1 });
			}

			// ˚ bobs like it's floating
			if (ringEl) {
				gsap.fromTo(
					ringEl,
					{ y: 1.5 },
					{ y: -2.5, duration: 2.4, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 0.3 }
				);
			}

			// ✿ slow idle spin (sped up on click via timeScale, so it never jumps)
			if (flowerEl) {
				flowerSpin = gsap.to(flowerEl, {
					rotation: "+=360",
					duration: 20,
					ease: "none",
					repeat: -1
				});
			}

			// ˖ bobs out of phase with ˚
			if (twinkleEl) {
				gsap.fromTo(
					twinkleEl,
					{ y: -1.5 },
					{ y: 2.5, duration: 2.8, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 0.8 }
				);
			}

			// ° drifts in a tiny orbit
			if (degreeEl) {
				gsap.to(degreeEl, {
					keyframes: { x: [0, 2, 0, -2, 0], y: [0, -2, -4, -2, 0] },
					easeEach: "sine.inOut",
					duration: 4.5,
					ease: "none",
					repeat: -1
				});
			}
		});

		return () => {
			ctx.revert();
			flowerSpin = undefined;
		};
	});

	// Keep every charm glyph rotating/scaling around its visual center
	$effect(() => {
		const glyphs = [sparkleEl, ringEl, flowerEl, twinkleEl, degreeEl].filter(
			(el): el is HTMLSpanElement => !!el
		);
		const cleanups = glyphs.map(centerOriginOnInk);
		return () => cleanups.forEach((cleanup) => cleanup());
	});

	// Quick monospace glyph scramble when mobile active route title changes
	$effect(() => {
		const current = selected;

		if (prevSelected === undefined) {
			prevSelected = current;
			mobileTitle = current;
			return;
		}

		if (prevSelected !== current) {
			prevSelected = current;
			const tween = scrambleText(
				current,
				(text) => {
					mobileTitle = text;
				},
				0.16
			);
			return () => tween?.kill();
		}
	});

	function spinFlower() {
		if (!flowerEl || prefersReducedMotion()) return;

		// Whirl the idle spin up, then let it coast back down to its lazy pace
		if (flowerSpin) {
			gsap
				.timeline()
				.to(flowerSpin, { timeScale: 45, duration: 0.08, ease: "power2.out" })
				.to(flowerSpin, { timeScale: 1, duration: 1.1, ease: "power3.out" });
		}
		gsap.fromTo(
			flowerEl,
			{ scale: 1.28 },
			{ scale: 1, duration: 0.35, ease: "elastic.out(1, 0.45)", overwrite: "auto" }
		);

		// The rest of the charm hops in a quick ripple outward from the flower
		const neighbours = [ringEl, twinkleEl, sparkleEl, degreeEl].filter(Boolean);
		gsap.fromTo(
			neighbours,
			{ yPercent: 0 },
			{
				yPercent: -28,
				duration: 0.12,
				ease: "power2.out",
				yoyo: true,
				repeat: 1,
				stagger: 0.05,
				overwrite: "auto"
			}
		);
	}
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Playwrite+IT+Moderna:wght@100..400&family=Space+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap"
		rel="stylesheet"
	/>
	<title>{data.url == "/" ? "" : data.url.split("/")[1] + " |"} toheeb eji</title>
	<link rel="icon" type="image/x-icon" href="/favicon.ico" />
</svelte:head>

<div class="dark font-inter bg-background relative h-screen w-screen overflow-hidden text-white">
	<IntroScreen />
	<DitherBackground />
	{#key data.url}
		<div class="relative z-10 flex h-full w-full items-center justify-center">
			<div
				class="flex w-full flex-col items-start space-y-2 p-4 sm:w-9/10 md:w-7/8 lg:w-7/10 xl:w-6/10"
			>
				<div bind:this={headerShell} class="text-primary w-full px-4 pt-8 pb-4 md:w-10/12 md:pb-6">
					<h1
						class="flex items-center justify-between max-md:-mx-4 max-md:-mb-2 max-md:px-4 max-md:pb-2"
					>
						<span
							data-dither-ink
							class="font-playwrite-it-moderna -mb-[0.45em] pb-[0.45em] text-3xl font-medium md:text-5xl lg:text-6xl"
						>
							<span data-intro-name>toheeb eji</span>
							<span class="inline-flex items-baseline select-none">
								<span bind:this={sparkleEl} class="inline-block">⋆</span><span
									bind:this={ringEl}
									class="inline-block">˚</span
								><button
									type="button"
									onclick={spinFlower}
									aria-label="Spin flower"
									class="inline-block cursor-pointer border-0 bg-transparent p-0 text-inherit"
								>
									<span bind:this={flowerEl} class="inline-block">✿</span>
								</button><span bind:this={twinkleEl} class="inline-block">˖</span><span
									bind:this={degreeEl}
									class="inline-block">°</span
								>
							</span>
						</span>
						<MobileSidebar {pages} {selected} />
					</h1>
				</div>
				<!-- navbar, floating over the background like the name -->
				<div bind:this={navShell} class="w-full px-2 max-md:mb-0 max-md:pb-2">
					<div data-dither-ink class="w-fit">
						<DesktopSidebar {pages} {selected} />
					</div>
					<div class="flex justify-center md:hidden">
						<span data-dither-ink class="text-primary font-space-mono text-lg font-medium"
							>{mobileTitle || selected}</span
						>
					</div>
				</div>
				<div
					bind:this={bodyShell}
					class="bg-secondary h-3/5 w-full space-y-2 rounded-[2rem] p-2 shadow-[0_24px_60px_rgba(1,1,4,0.85)]"
				>
					<div
						in:slide={{ axis: "y", delay: transitionDuration, duration: transitionDuration }}
						out:slide={{ axis: "y", duration: transitionDuration }}
					>
						<!-- Content -->
						{@render children()}
					</div>
				</div>
			</div>
		</div>
	{/key}
</div>
