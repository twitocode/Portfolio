<script lang="ts">
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import { staggerReveal } from "#lib/animations.js";
	import ResumeModal from "#lib/components/resume/resume-modal.svelte";
	import * as Card from "#lib/components/ui/card/index.js";
	import IconArrowTopRight from "~icons/mdi/arrow-top-right";
	import IconCheck from "~icons/mdi/check";
	import IconCopy from "~icons/mdi/content-copy";
	import IconEmail from "~icons/mdi/email-outline";
	import IconResume from "~icons/mdi/file-document-outline";
	import IconGithub from "~icons/mdi/github";
	import IconLinkedin from "~icons/mdi/linkedin";

	const email = "toheebeji@gmail.com";
	let copied = $state(false);
	let copyTimeout: ReturnType<typeof setTimeout> | undefined;

	async function copyEmail() {
		try {
			await navigator.clipboard.writeText(email);
			copied = true;
			clearTimeout(copyTimeout);
			copyTimeout = setTimeout(() => {
				copied = false;
			}, 2000);
		} catch {
			copied = false;
		}
	}

	$effect(() => {
		return () => clearTimeout(copyTimeout);
	});
</script>

<section
	use:staggerReveal
	use:scrollThumb
	class="bg-background no-scrollbar grid h-auto max-h-[500px] w-full grid-cols-1 gap-2.25 overflow-auto rounded-3xl p-2 md:grid-cols-2"
>
	<!-- Email -->
	<Card.Root
		class="group hover:bg-primary/10 gap-3 rounded-2xl border-transparent bg-transparent py-4 shadow-none"
	>
		<Card.Header class="px-4">
			<div class="flex items-start justify-between gap-2">
				<a href="mailto:{email}" class="flex min-w-0 items-center gap-3">
					<span class=" text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
						<IconEmail class="size-5" />
					</span>
					<span class="min-w-0">
						<span class="font-space-mono block text-base font-semibold">Email</span>
						<span class="text-muted-foreground group-hover:text-accent block truncate text-sm">
							{email}
						</span>
					</span>
				</a>
				<button
					type="button"
					onclick={copyEmail}
					class="hover: hover:text-primary font-space-mono inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/70"
					aria-label="Copy email address"
				>
					{#if copied}
						<IconCheck class="text-primary size-3.5" />
						<span class="text-primary">Copied</span>
					{:else}
						<IconCopy class="size-3.5" />
						<span>Copy</span>
					{/if}
				</button>
			</div>
		</Card.Header>
	</Card.Root>

	<!-- GitHub -->
	<a
		href="https://github.com/twitocode"
		target="_blank"
		rel="noopener noreferrer"
		class="group block"
	>
		<Card.Root
			class="group-hover:bg-primary/10 h-full gap-3 rounded-2xl border-transparent bg-transparent py-4 shadow-none"
		>
			<Card.Header class="px-4">
				<div class="flex items-start justify-between gap-2">
					<div class="flex min-w-0 items-center gap-3">
						<span
							class=" text-primary flex size-10 shrink-0 items-center justify-center rounded-lg"
						>
							<IconGithub class="size-5" />
						</span>
						<div class="min-w-0">
							<span class="font-space-mono block text-base font-semibold">GitHub</span>
							<span class="text-muted-foreground group-hover:text-accent block truncate text-sm">
								@twitocode
							</span>
						</div>
					</div>
					<IconArrowTopRight
						class="text-muted-foreground group-hover:text-primary size-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
					/>
				</div>
			</Card.Header>
		</Card.Root>
	</a>

	<!-- LinkedIn -->
	<a
		href="https://www.linkedin.com/in/toheeb-eji-880b72325/"
		target="_blank"
		rel="noopener noreferrer"
		class="group block"
	>
		<Card.Root
			class="group-hover:bg-primary/10 h-full gap-3 rounded-2xl border-transparent bg-transparent py-4 shadow-none"
		>
			<Card.Header class="px-4">
				<div class="flex items-start justify-between gap-2">
					<div class="flex min-w-0 items-center gap-3">
						<span
							class=" text-primary flex size-10 shrink-0 items-center justify-center rounded-lg"
						>
							<IconLinkedin class="size-5" />
						</span>
						<div class="min-w-0">
							<span class="font-space-mono block text-base font-semibold">LinkedIn</span>
							<span class="text-muted-foreground group-hover:text-accent block truncate text-sm">
								Toheeb Eji
							</span>
						</div>
					</div>
					<IconArrowTopRight
						class="text-muted-foreground group-hover:text-primary size-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
					/>
				</div>
			</Card.Header>
		</Card.Root>
	</a>

	<!-- Resume -->
	<ResumeModal>
		{#snippet trigger(openModal)}
			<button type="button" onclick={openModal} class="group block w-full cursor-pointer text-left">
				<Card.Root
					class="group-hover:bg-primary/10 h-full gap-3 rounded-2xl border-transparent bg-transparent py-4 shadow-none"
				>
					<Card.Header class="px-4">
						<div class="flex items-start justify-between gap-2">
							<div class="flex min-w-0 items-center gap-3">
								<span
									class=" text-primary flex size-10 shrink-0 items-center justify-center rounded-lg"
								>
									<IconResume class="size-5" />
								</span>
								<div class="min-w-0">
									<span class="font-space-mono block text-base font-semibold">Resume</span>
									<span
										class="text-muted-foreground group-hover:text-accent block truncate text-sm"
									>
										View or download PDF
									</span>
								</div>
							</div>
							<IconArrowTopRight
								class="text-muted-foreground group-hover:text-primary size-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
							/>
						</div>
					</Card.Header>
				</Card.Root>
			</button>
		{/snippet}
	</ResumeModal>
</section>
