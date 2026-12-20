<script lang="ts">
	import { Badge } from "#lib/components/ui/badge/index.js";
	import * as Card from "#lib/components/ui/card/index.js";
	import type { Project } from "#lib/types.js";
	import { getThemeBadgeClass } from "#lib/utils.js";

	const { project }: { project: Project } = $props();
</script>

<Card.Root class="border-border/40 flex h-full flex-col gap-4 rounded-2xl pt-2 pb-4">
	<Card.Content class="px-2">
		<img
			src={project.image}
			alt="{project.title} preview"
			class="aspect-video w-full rounded-[7px] border border-white/10 object-cover"
		/>
	</Card.Content>
	<Card.Header class="flex-1 content-start px-4">
		<Card.Title class="font-space-mono flex items-center justify-between gap-2 text-xl">
			<span class="tracking-tighter">{project.title}</span>
			<div class="flex shrink-0 gap-2 pointer-coarse:gap-4">
				{#each project.links as link (link.url)}
					<a
						class="text-accent flex items-center space-x-1 hover:text-white"
						href={link.url}
						target="_blank"
						rel="noopener noreferrer"
						aria-label={link.alt}
						title={link.alt}
					>
						{#if link.icon}
							<link.icon />
						{/if}
					</a>
				{/each}
			</div>
		</Card.Title>
		<Card.Description class="leading-relaxed">{project.summary}</Card.Description>
	</Card.Header>
	<Card.Footer class="mt-auto flex w-full flex-wrap gap-1.5 px-4">
		{#each project.stack as tag, i (tag.tag)}
			<Badge
				variant="secondary"
				class={[getThemeBadgeClass(i), "flex items-center gap-1 hover:scale-105"]}
			>
				{#if tag.icon}
					<tag.icon />
				{/if}
				{tag.tag}
			</Badge>
		{/each}
	</Card.Footer>
</Card.Root>
