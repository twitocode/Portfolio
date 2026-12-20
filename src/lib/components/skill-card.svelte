<script lang="ts">
	import * as Card from "#lib/components/ui/card/index.js";
	import type { Skill } from "#lib/types.js";
	import Badge from "./ui/badge/badge.svelte";
	import { getThemeBadgeClass } from "#lib/utils.js";

	const { skill }: { skill: Skill } = $props();
</script>

<Card.Root class="h-full w-full gap-2 space-y-0 rounded-2xl border-0">
	<Card.Header>
		<Card.Title>
			<span class="flex flex-col space-y-1">
				<span class="font-space-mono flex items-center space-x-3"
					><skill.icon class="text-primary text-xl" />
					<span class="sm:text-md text-sm tracking-tighter lg:text-lg xl:text-xl">{skill.name}</span
					></span
				>
			</span>
		</Card.Title>
	</Card.Header>
	<Card.Content class="">
		<div class="flex w-full flex-wrap gap-2">
			{#each skill.items as item, i (item.tag)}
				<Badge
					variant="secondary"
					class={[getThemeBadgeClass(i), "flex items-center gap-1 hover:scale-105"]}
				>
					{#if item.icon}
						<item.icon />
					{/if}
					{item.tag}
				</Badge>
			{/each}
		</div>
	</Card.Content>
</Card.Root>
