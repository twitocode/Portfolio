<script lang="ts">
	import DesktopSidebar from "#lib/components/desktop-sidebar.svelte";
	import DitherBackground from "#lib/components/dither-background.svelte";
	import MobileSidebar from "#lib/components/mobile-sidebar.svelte";
	import { dev } from "$app/env";
	import { page } from "$app/state";
	import { inject, pageview } from "@vercel/analytics";
	import { slide } from "svelte/transition";
	import "../app.css";

	let { children, data } = $props();

	// @vercel/analytics/sveltekit imports $app/stores, which SvelteKit 3 removed
	inject({
		mode: dev ? "development" : "production",
		framework: "sveltekit",
		disableAutoTrack: true
	});

	$effect(() => {
		if (page.route.id) {
			pageview({ route: page.route.id, path: page.url.pathname });
		}
	});

	let pages = [
		"Home",
		"About",
		"Projects",
		"Experience",
		"Education",
		"Skills",
		"Hackathons",
		"Contact"
	];

	let transitionDuration = 400;
	let selected = $derived(page.url.pathname.split("/")[1] || "home");
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Playwrite+IT+Moderna:wght@100..400&family=Space+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap"
		rel="stylesheet"
	/>
	<title>{data.url == "/" ? "" : data.url.split("/")[1] + " |"} toheeb eji</title>
	<link rel="icon" type="image/x-icon" href="/favicon.ico" />
</svelte:head>

<div class="dark font-inter bg-background relative h-screen w-screen overflow-hidden text-white">
	<DitherBackground />
	{#key data.url}
		<div class="relative z-10 flex h-full w-full items-center justify-center">
			<div
				class="flex w-full flex-col items-start space-y-2 p-4 sm:w-9/10 md:w-7/8 lg:w-7/10 xl:w-6/10"
			>
				<div
					class="bg-secondary text-primary w-full rounded-t-3xl px-4 py-8 shadow-[0_24px_60px_rgba(1,1,4,0.85)] md:w-10/12"
				>
					<h1 class="flex items-center justify-between">
						<span class="font-playwrite-it-moderna text-3xl font-medium md:text-5xl lg:text-6xl"
							>toheeb eji ⋆˚✿˖°</span
						>
						<MobileSidebar {pages} {selected} />
					</h1>
				</div>
				<div
					class="bg-secondary rounded-t-0 h-3/5 w-full space-y-2 rounded-b-3xl p-2 shadow-[0_24px_60px_rgba(1,1,4,0.85)] md:rounded-tr-3xl"
				>
					<!-- navbar -->
					<DesktopSidebar {pages} {selected} />
					<span class="text-primary font-space-mono block text-center text-lg font-medium md:hidden"
						>{selected}</span
					>
					<div
						in:slide={{ axis: "y", delay: transitionDuration, duration: transitionDuration }}
						out:slide={{ axis: "y", duration: transitionDuration }}
					>
						<!-- Content -->
						{@render children()}
					</div>
				</div>
			</div>
		</div>
	{/key}
</div>
