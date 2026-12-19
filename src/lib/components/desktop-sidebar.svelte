<script lang="ts" module>
	let lastIndicator: { x: number; width: number } | null = null;
</script>

<script lang="ts">
	import { prefersReducedMotion } from "#lib/animations.js";
	import { gsap } from "gsap";

	interface Props {
		pages: string[];
		selected: string;
	}

	const { pages, selected }: Props = $props();

	let indicatorEl: HTMLSpanElement | undefined = $state();
	let linkEls: Record<string, HTMLAnchorElement | undefined> = {};

	function positionIndicator(instant: boolean) {
		const activeEl = linkEls[selected];
		if (!activeEl || !indicatorEl) return;

		const left = activeEl.offsetLeft;
		const width = activeEl.offsetWidth;

		if (instant || !lastIndicator || prefersReducedMotion()) {
			gsap.set(indicatorEl, { x: left, width, opacity: 1 });
		} else {
			gsap.fromTo(
				indicatorEl,
				{ x: lastIndicator.x, width: lastIndicator.width, opacity: 1 },
				{
					x: left,
					width,
					opacity: 1,
					duration: 0.2,
					ease: "power3.out",
					overwrite: "auto"
				}
			);
		}

		lastIndicator = { x: left, width };
	}

	$effect(() => {
		void selected;
		positionIndicator(false);
	});

	$effect(() => {
		function onResize() {
			positionIndicator(true);
		}
		window.addEventListener("resize", onResize);
		return () => {
			window.removeEventListener("resize", onResize);
			if (indicatorEl) gsap.killTweensOf(indicatorEl);
		};
	});
</script>

<div class="relative hidden space-x-2 px-2 pb-1 text-white md:flex">
	{#each pages as page, index (page)}
		{@const key = page.toLowerCase()}
		<a
			bind:this={linkEls[key]}
			href="/{page === 'Home' ? '' : key}"
			class="font-space-mono hover:opacity-50 {key === selected ? 'text-primary' : ''}"
		>
			{key}
		</a>
		{#if index !== pages.length - 1}
			<p class="select-none">•</p>
		{/if}
	{/each}
	<span
		bind:this={indicatorEl}
		aria-hidden="true"
		class="bg-primary pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full opacity-0"
	></span>
</div>
