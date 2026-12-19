<script lang="ts">
	import { prefersReducedMotion } from "#lib/animations.js";
	import { gsap } from "gsap";
	import IconHamburgerMenu from "~icons/ci/hamburger-md";
	import IconClose from "~icons/mdi/close";

	interface Props {
		pages: string[];
		selected: string;
	}

	const { pages, selected }: Props = $props();

	let open = $state(false);
	let overlayEl: HTMLDivElement | undefined = $state();
	let linksWrapEl: HTMLDivElement | undefined = $state();

	function openMenu() {
		if (open) return;
		open = true;

		if (!overlayEl || !linksWrapEl) return;
		gsap.killTweensOf(overlayEl);
		const links = linksWrapEl.querySelectorAll("a");
		gsap.killTweensOf(links);

		if (prefersReducedMotion()) {
			gsap.set(overlayEl, { opacity: 1 });
			gsap.set(links, { y: 0, opacity: 1 });
			return;
		}

		gsap.fromTo(overlayEl, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "power2.out" });
		gsap.fromTo(
			links,
			{ y: 12, opacity: 0 },
			{
				y: 0,
				opacity: 1,
				duration: 0.22,
				stagger: 0.03,
				ease: "power3.out",
				clearProps: "transform"
			}
		);
	}

	function closeMenu() {
		if (!open) return;

		if (!overlayEl || prefersReducedMotion()) {
			open = false;
			if (overlayEl) gsap.set(overlayEl, { opacity: 0 });
			return;
		}

		gsap.killTweensOf(overlayEl);
		gsap.to(overlayEl, {
			opacity: 0,
			duration: 0.14,
			ease: "power2.in",
			onComplete: () => {
				open = false;
			}
		});
	}

	$effect(() => {
		return () => {
			if (overlayEl) gsap.killTweensOf(overlayEl);
			if (linksWrapEl) gsap.killTweensOf(linksWrapEl.querySelectorAll("a"));
		};
	});
</script>

<svelte:window onkeydown={(e) => open && e.key === "Escape" && closeMenu()} />

<button
	type="button"
	onclick={openMenu}
	aria-label="Open navigation menu"
	aria-expanded={open}
	data-dither-ink
	class="cursor-pointer text-white md:hidden"
>
	<IconHamburgerMenu class="text-3xl" />
</button>

<div
	bind:this={overlayEl}
	role="dialog"
	aria-modal={open}
	aria-label="Navigation"
	class={[
		open ? "pointer-events-auto" : "pointer-events-none",
		"fixed inset-0 z-50 h-screen w-screen bg-black/90 opacity-0 backdrop-blur-sm md:hidden"
	]}
>
	<button
		type="button"
		onclick={closeMenu}
		aria-label="Close navigation menu"
		class="absolute top-6 right-6 cursor-pointer rounded-md p-2 text-white hover:bg-white/10"
	>
		<IconClose class="size-7" />
	</button>
	<div
		bind:this={linksWrapEl}
		class="flex h-full w-full flex-col items-center justify-center space-y-5 text-center"
	>
		{#each pages as page (page)}
			{@const key = page.toLowerCase()}
			<a
				href="/{page === 'Home' ? '' : key}"
				class="font-space-mono text-foreground text-xl {key === selected ? 'text-primary' : ''}"
				onclick={closeMenu}
			>
				{key}
			</a>
		{/each}
	</div>
</div>
