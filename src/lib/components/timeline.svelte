<script lang="ts">
	import { gsap } from "gsap";
	import { pageRevealDelay, prefersReducedMotion } from "#lib/animations.js";
	import type { Entry } from "#lib/data/history.js";
	import IconTrophy from "~icons/mdi/trophy-outline";

	let { entries }: { entries: Entry[] } = $props();

	let list: HTMLOListElement;
	let rail: HTMLSpanElement;

	$effect(() => {
		if (prefersReducedMotion()) return;
		const start = pageRevealDelay();
		const ctx = gsap.context(() => {
			const items = list.querySelectorAll("[data-item]");
			const dots = list.querySelectorAll("[data-dot]");
			// The rail draws downward and each dot pops as the line reaches it
			gsap.from(rail, {
				scaleY: 0,
				transformOrigin: "top",
				duration: 0.45,
				delay: start,
				ease: "power2.out"
			});
			gsap.from(dots, {
				scale: 0,
				duration: 0.18,
				delay: start,
				stagger: 0.45 / Math.max(1, dots.length),
				ease: "back.out(3)"
			});
			gsap.from(items, {
				y: 8,
				opacity: 0,
				duration: 0.24,
				delay: start,
				stagger: 0.45 / Math.max(1, items.length),
				ease: "power2.out",
				clearProps: "transform,opacity",
				onComplete: () => {
					list.dispatchEvent(new CustomEvent("revealend", { bubbles: true }));
				}
			});
		}, list);
		return () => ctx.revert();
	});
</script>

<ol bind:this={list} class="relative px-2 pb-2">
	<span
		bind:this={rail}
		aria-hidden="true"
		class="bg-primary/30 absolute top-5 bottom-6 left-[calc(0.5rem+7rem+0.75rem+0.5rem)] w-px max-sm:left-4"
	></span>
	{#each entries as entry (entry.id)}
		<li
			class="grid grid-cols-[7rem_1rem_minmax(0,1fr)] gap-x-3 py-3 max-sm:grid-cols-[1rem_minmax(0,1fr)]"
		>
			<time class="font-space-mono pt-0.5 text-right text-xs leading-5 text-white/45 max-sm:hidden"
				>{entry.date}</time
			>
			<span class="flex justify-center pt-1.5">
				<span data-dot class="bg-primary ring-background size-2.5 rounded-full ring-4"></span>
			</span>
			<div data-item class="min-w-0 space-y-1.5">
				<!-- Title wraps; the logo and links sit in line-height boxes so they align with its first line -->
				<div class="flex items-start gap-2.5">
					<span class="flex h-6 shrink-0 items-center sm:h-7">
						<img src={entry.image} alt="" class="size-5 rounded-[3px] object-contain" />
					</span>
					<h3
						class="font-space-mono min-w-0 text-base font-bold tracking-tighter text-balance sm:text-lg"
					>
						{entry.title}
					</h3>
					{#if entry.links.length}
						<!-- Pinned to the far right on mobile; right after the title on wider screens -->
						<span class="flex h-6 shrink-0 items-center gap-2 max-sm:ml-auto sm:h-7">
							{#each entry.links as link (link.url)}
								<a
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={link.alt}
									title={link.alt}
									class="text-accent hover:text-white"
								>
									{#if link.icon}<link.icon class="size-4.5" />{:else}{link.alt}{/if}
								</a>
							{/each}
						</span>
					{/if}
				</div>
				{#if entry.subtitle}
					<p class="text-primary text-sm italic">{entry.subtitle}</p>
				{/if}
				<time class="font-space-mono block text-xs text-white/45 sm:hidden">{entry.date}</time>
				{#if entry.award}
					<p
						class="inline-flex items-center gap-1.5 rounded-full bg-[#262b65] px-2.5 py-1 text-xs font-medium text-white"
					>
						<IconTrophy class="size-3.5" />{entry.award}
					</p>
				{/if}
				{#if entry.points.length}
					<ul class="list-outside list-disc space-y-0.5 pl-4 text-sm text-white/80">
						{#each entry.points as point (point)}
							<li>{point}</li>
						{/each}
					</ul>
				{/if}
			</div>
		</li>
	{/each}
</ol>
