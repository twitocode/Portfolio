<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import type { Experience, Point } from "#lib/types.js";

	const { experience }: { experience: Experience } = $props();
</script>

{#snippet experiencePoint(point: Point)}
	<li>
		{point.content}
		{#if point.children}
			<ul class="">
				{#each point.children as child}
					{@render experiencePoint(child)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<Card.Root class="w-full gap-2 space-y-0 rounded-2xl border-0">
	<Card.Header>
		<Card.Title
			class={["flex flex-col justify-center", experience.title ? "space-y-4" : "space-y-1"]}
		>
			<span class="flex flex-col space-y-1">
				<span class="font-space-mono flex items-center justify-between gap-3">
					<span class="flex items-center space-x-3">
						<img src={experience.imageUrl} alt="" class="max-h-5 min-h-5 rounded-[2px]" />
						<span class="sm:text-md text-sm tracking-tighter lg:text-lg xl:text-xl"
							>{experience.organization}</span
						>
					</span>
					{#if experience.links?.length}
						<div class="flex gap-2 pointer-coarse:gap-4">
							{#each experience.links as link (link.url)}
								<a
									class="text-accent hover:text-accent flex items-center space-x-1 text-xl hover:underline"
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={link.alt}
									title={link.alt}
								>
									{#if link.icon}
										<link.icon />
									{:else}
										<span class="text-sm">{link.alt}</span>
									{/if}
								</a>
							{/each}
						</div>
					{/if}
				</span>
				{#if experience.title}
					<span class="text-primary italic">{experience.title}</span>
				{/if}
			</span>
			<span class="flex items-center space-x-1">
				<span class="text-sm text-gray-50 opacity-50">{experience.startDate}</span>
				<span class=" text-gray-50 opacity-50">-</span>
				<span class="text-sm text-gray-50 opacity-50">{experience.endDate ?? "Present"}</span>
			</span>
		</Card.Title>
	</Card.Header>
	{#if experience.points.length > 0}
		<Card.Content class="">
			<ul class="prose text-foreground prose-sm list-outside list-disc pl-5">
				{#each experience.points as item}
					{@render experiencePoint(item)}
				{/each}
			</ul>
		</Card.Content>
	{/if}
</Card.Root>
