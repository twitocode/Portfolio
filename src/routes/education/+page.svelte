<script lang="ts">
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import { staggerReveal } from "#lib/animations.js";
	import EducationCard from "#lib/components/education-card.svelte";
	import type { Education } from "#lib/types.js";
	import IconSchoolOutline from "~icons/mdi/school-outline";
	import IconArrowDown from "~icons/mdi/arrow-down";

	const schools = $state<Array<Education>>([
		{
			name: "McMaster University",
			program: "Honours Computer Science & Minor in Statistics",
			startDate: "Sept 2025",
			graduationDate: "Present",
			imageUrl: "/education/mcmaster.png",
			points: [
				{
					content: "GPA - 3.78"
				}
			]
		},
		{
			name: "Bishop Ryan Catholic Secondary School",
			startDate: "Sept 2021",
			graduationDate: "June 2025",
			imageUrl: "/education/bishop_ryan_css.png",
			points: [
				{
					content: `HWCDSB Director's Award Winner`
				},
				{
					content: "Computer Studies Grad-Award Winner"
				}
			]
		}
	]);
</script>

<section
	use:staggerReveal
	use:scrollThumb
	class="to-primary from-background bg-background no-scrollbar grid h-auto max-h-[500px] w-full grid-cols-1 gap-2.25 overflow-auto rounded-3xl p-2"
>
	{#each schools as school, i}
		<span class="flex w-full flex-col items-center space-y-2">
			<EducationCard education={school} />
			<!-- {#if i < schools.length - 1}
        <IconArrowDown />
      {/if} -->
		</span>
	{/each}
</section>
