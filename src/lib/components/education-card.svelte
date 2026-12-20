<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import type { Education, Point } from "#lib/types.js";

	const { education }: { education: Education } = $props();
</script>

{#snippet educationPoint(point: Point)}
	<li>
		{point.content}
		{#if point.children}
			<ul class="">
				{#each point.children as child}
					{@render educationPoint(child)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<Card.Root class="w-full gap-2 space-y-0 rounded-2xl border-0">
	<Card.Header>
		<Card.Title
			class={["flex flex-col justify-center", education.program ? "space-y-4" : "space-y-1"]}
		>
			<span class="flex flex-col space-y-1">
				<span class="font-space-mono flex items-center space-x-3">
					<img src={education.imageUrl} alt="" class="max-h-5 min-h-5" />

					<span class="sm:text-md text-sm tracking-tighter lg:text-lg xl:text-xl"
						>{education.name}</span
					></span
				>
				<span class="text-primary italic">{education.program}</span>
			</span>
			<span class="text-sm text-gray-50 opacity-50"
				>{education.startDate} - {education.graduationDate}</span
			>
		</Card.Title>
	</Card.Header>
	{#if education.points.length > 0}
		<Card.Content class="">
			<ul class="prose text-foreground prose-sm list-outside list-disc pl-5">
				{#each education.points as item}
					{@render educationPoint(item)}
				{/each}
			</ul>
		</Card.Content>
	{/if}
</Card.Root>
