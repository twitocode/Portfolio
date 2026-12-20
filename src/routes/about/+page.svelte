<script lang="ts">
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import { staggerReveal } from "#lib/animations.js";
	import earthHorizon from "#lib/assets/earth-horizon.webp";
</script>

<main
	use:staggerReveal
	use:scrollThumb
	class="bg-background no-scrollbar flex h-auto max-h-[500px] w-full flex-col gap-4 overflow-auto rounded-3xl p-2"
>
	<!-- Dithered Earth horizon banner -->
	<div class="relative h-28 w-full shrink-0 overflow-hidden rounded-t-2xl sm:h-36">
		<img
			src={earthHorizon}
			alt="Dithered orbital view of Earth's horizon"
			class="h-full w-full [mask-image:linear-gradient(to_bottom,black_0%,black_28%,rgb(0_0_0/0.6)_56%,rgb(0_0_0/0.18)_82%,transparent_100%)] object-cover object-[center_28%]"
		/>
	</div>

	<!-- Bio -->
	<div class="space-y-3 px-2 text-sm leading-relaxed text-white/85 sm:text-base">
		<p>
			I’m Toheeb, a <span class="text-primary font-medium">Computer Science</span> student currently
			attending McMaster University in Hamilton, Ontario. I have a passion for building practical and
			creative solutions through code.
		</p>
		<p class="text-white/70">
			I’m always learning new technologies, refining my skills, and exploring ways to turn my ideas
			into useful products for others.
		</p>
	</div>
</main>
