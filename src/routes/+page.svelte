<script lang="ts">
	import { prefersReducedMotion, scrambleText, staggerReveal } from "#lib/animations.js";
	import saturnFrames from "#lib/assets/saturn-frames.png";
	import DitheredSaturn from "#lib/components/dithered-saturn.svelte";
	import ResumeModal from "#lib/components/resume/resume-modal.svelte";
	import { gsap } from "gsap";

	let saturnEl: HTMLDivElement | undefined = $state();
	let helloText = $state("Hello!");

	$effect(() => {
		if (prefersReducedMotion()) return;

		const ctx = gsap.context(() => {
			if (saturnEl) {
				gsap.fromTo(
					saturnEl,
					{ y: 5 },
					{
						y: -5,
						duration: 3,
						ease: "sine.inOut",
						repeat: -1,
						yoyo: true
					}
				);
			}
		});

		const scramble = scrambleText(
			"Hello!",
			(text) => {
				helloText = text;
			},
			0.2
		);

		return () => {
			ctx.revert();
			scramble?.kill();
		};
	});
</script>

<svelte:head>
	<link rel="preload" as="image" href={saturnFrames} />
</svelte:head>

<section
	class="to-primary from-background bg-background grid h-auto w-full grid-cols-1 gap-4 rounded-2xl px-2 pt-2 md:grid-cols-2"
>
	<div class="flex h-full w-full items-center justify-center">
		<div bind:this={saturnEl}>
			<DitheredSaturn class="size-40 md:size-80 lg:size-100" />
		</div>
	</div>
	<div
		use:staggerReveal={{ y: 8, duration: 0.24, stagger: 0.05 }}
		class="relative z-10 flex h-full flex-col items-center justify-center space-y-4 pb-4 text-center md:mr-10 md:mb-0 md:items-start md:text-left"
	>
		<h1 class="text-4xl font-bold">{helloText}</h1>
		<p class="text-lg text-white">
			I'm a software engineer from Ontario, Canada!🍁 Currently attending <a
				href="https://www.mcmaster.ca"
				class="underline underline-offset-8 hover:opacity-50">McMaster U</a
			>.
		</p>
		<div class="text-primary">
			<ResumeModal />
		</div>
	</div>
</section>
