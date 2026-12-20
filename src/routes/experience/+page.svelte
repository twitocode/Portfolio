<script lang="ts">
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import { staggerReveal } from "#lib/animations.js";
	import ExperienceCard from "#lib/components/experience.card.svelte";
	import type { Experience } from "#lib/types.js";
	import IconGithub from "~icons/mdi/github";
	import IconWeb from "~icons/mdi/web";

	const experiences = $state<Experience[]>([
		{
			title: "Software Developer",
			organization: "Google Developer Group",
			startDate: "September 2026",
			points: [
				{
					content: "Built Sentinel's Python MCP server and tools for agentic PR security reviews."
				}
			],
			imageUrl: "/experience/gdg.webp",
			links: [
				{
					url: "https://github.com/DSC-McMaster-U/sentinel",
					alt: "Source Code",
					icon: IconGithub
				}
			]
		},
		{
			title: "Web Developer",
			organization: "McMaster Computer Science Society",
			startDate: "September 2026",
			points: [
				{
					content:
						"Built and maintained the society's public web platform using Next.js and TypeScript."
				}
			],
			imageUrl: "/experience/css.webp",
			links: [
				{
					url: "https://mcmastercss.com",
					alt: "Website",
					icon: IconWeb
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
	{#each experiences as experience, i}
		<span class="flex w-full flex-col items-center space-y-2">
			<ExperienceCard {experience} />
		</span>
	{/each}
</section>
