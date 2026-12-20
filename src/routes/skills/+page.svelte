<script lang="ts">
	import { staggerReveal } from "#lib/animations.js";
	import { Badge } from "#lib/components/ui/badge/index.js";
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import type { Skill, SkillLevel } from "#lib/types.js";
	import { levelBadgeClass, skillLevels } from "#lib/utils.js";
	import IconCodeBraces from "~icons/mdi/code-braces";
	import IconDatabase from "~icons/mdi/database";
	import IconLayersTriple from "~icons/mdi/layers-triple";
	import IconPalette from "~icons/mdi/palette";
	import IconToolbox from "~icons/mdi/toolbox";

	import IconCSharp from "~icons/simple-icons/csharp";
	import IconCSS3 from "~icons/simple-icons/css3";
	import IconDocker from "~icons/simple-icons/docker";
	import IconDotNet from "~icons/simple-icons/dotnet";
	import IconExpo from "~icons/simple-icons/expo";
	import IconFastAPI from "~icons/simple-icons/fastapi";
	import IconFigma from "~icons/simple-icons/figma";
	import IconGit from "~icons/simple-icons/git";
	import IconGitHubActions from "~icons/simple-icons/githubactions";
	import IconGO from "~icons/simple-icons/go";
	import IconGoogleCloud from "~icons/simple-icons/googlecloud";
	import IconHTML5 from "~icons/simple-icons/html5";
	import IconJavaScript from "~icons/simple-icons/javascript";
	import IconLangChain from "~icons/simple-icons/langchain";
	import IconMapbox from "~icons/simple-icons/mapbox";
	import IconMCP from "~icons/simple-icons/modelcontextprotocol";
	import IconMongoDB from "~icons/simple-icons/mongodb";
	import IconNext from "~icons/simple-icons/nextdotjs";
	import IconPostgres from "~icons/simple-icons/postgresql";
	import IconPython from "~icons/simple-icons/python";
	import IconRailway from "~icons/simple-icons/railway";
	import IconReact from "~icons/simple-icons/react";
	import IconRedis from "~icons/simple-icons/redis";
	import IconShadcn from "~icons/simple-icons/shadcnui";
	import IconSQLite from "~icons/simple-icons/sqlite";
	import IconSvelte from "~icons/simple-icons/svelte";
	import IconTailwind from "~icons/simple-icons/tailwindcss";
	import IconTypeScript from "~icons/simple-icons/typescript";
	import IconUnity from "~icons/simple-icons/unity";
	import IconVercel from "~icons/simple-icons/vercel";

	const skills: Skill[] = [
		{
			name: "Languages",
			icon: IconCodeBraces,
			items: [
				{ tag: "Go", colour: "go", icon: IconGO, level: "daily" },
				{ tag: "C#", colour: "purple", icon: IconCSharp, level: "daily" },
				{ tag: "TypeScript", colour: "blue", icon: IconTypeScript, level: "daily" },
				{ tag: "JavaScript", colour: "yellow", icon: IconJavaScript, level: "daily" },
				{ tag: "Python", colour: "dark_blue", icon: IconPython, level: "comfortable" },
				{ tag: "SQL", colour: "sky", icon: IconDatabase, level: "comfortable" },
				{ tag: "HTML", colour: "orange", icon: IconHTML5, level: "comfortable" },
				{ tag: "CSS", colour: "blue", icon: IconCSS3, level: "comfortable" }
			]
		},
		{
			name: "Frameworks & Libraries",
			icon: IconLayersTriple,
			items: [
				{ tag: "React", colour: "blue_light", icon: IconReact, level: "daily" },
				{ tag: "Next.js", colour: "black", icon: IconNext, level: "comfortable" },
				{ tag: "SvelteKit", colour: "orange", icon: IconSvelte, level: "comfortable" },
				{ tag: "React Native", colour: "blue_light", icon: IconReact, level: "familiar" },
				{ tag: "Expo", colour: "black", icon: IconExpo, level: "familiar" },
				{ tag: "ASP.NET Core", colour: "purple", icon: IconDotNet, level: "daily" },

				{ tag: "FastAPI", colour: "emerald", icon: IconFastAPI, level: "comfortable" },

				{ tag: "MCP", colour: "neutral", icon: IconMCP, level: "familiar" },
				{ tag: "LangChain", colour: "emerald", icon: IconLangChain, level: "familiar" },

				{ tag: "Mapbox GL JS", colour: "blue", icon: IconMapbox, level: "familiar" },
				{ tag: "Unity", colour: "neutral", icon: IconUnity, level: "familiar" }
			]
		},
		{
			name: "Databases",
			icon: IconDatabase,
			items: [
				{ tag: "PostgreSQL", colour: "sky", icon: IconPostgres, level: "daily" },
				{ tag: "SQLite", colour: "sky", icon: IconSQLite, level: "comfortable" },
				{ tag: "Redis", colour: "red", icon: IconRedis, level: "familiar" },
				{ tag: "MongoDB", colour: "green", icon: IconMongoDB, level: "familiar" }
			]
		},
		{
			name: "Tools & Platforms",
			icon: IconToolbox,
			items: [
				{ tag: "Git", colour: "orange", icon: IconGit, level: "daily" },
				{ tag: "GitHub Actions", colour: "blue", icon: IconGitHubActions, level: "familiar" },
				{ tag: "Docker", colour: "blue_deep", icon: IconDocker, level: "familiar" },
				{ tag: "Google Cloud", colour: "yellow", icon: IconGoogleCloud, level: "familiar" },
				{ tag: "Vercel", colour: "black", icon: IconVercel, level: "comfortable" },
				{ tag: "Railway", colour: "purple", icon: IconRailway, level: "familiar" }
			]
		},
		{
			name: "Design & UI",
			icon: IconPalette,
			items: [
				{ tag: "Figma", colour: "purple", icon: IconFigma, level: "comfortable" },
				{ tag: "Tailwind CSS", colour: "cyan", icon: IconTailwind, level: "daily" },
				{ tag: "shadcn/ui", colour: "black", icon: IconShadcn, level: "daily" },
				{ tag: "Responsive Design", colour: "green", level: "daily" }
			]
		}
	];

	const rank = (level: SkillLevel = "familiar") => skillLevels.indexOf(level);
	// Strongest first inside each row, so the shading reads light → dark
	const rows = skills.map((skill) => ({
		...skill,
		items: [...skill.items].sort((a, b) => rank(a.level) - rank(b.level))
	}));
</script>

<section
	use:scrollThumb
	class="bg-background no-scrollbar h-auto max-h-[500px] w-full overflow-auto rounded-3xl p-2"
>
	<div use:staggerReveal={{ selector: "[data-reveal]" }} class="px-3 py-2">
		<!-- One grid for every row, so the label column fits the longest label and all rows align -->
		<div
			class="grid grid-cols-1 gap-y-2 sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-x-8 sm:gap-y-5"
		>
			<!-- Legend: the badge shade is the level; sits in the badge column so it lines up with them -->
			<span aria-hidden="true" class="max-sm:hidden"></span>
			<div
				data-reveal
				class="font-space-mono flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45 max-sm:justify-center"
			>
				{#each skillLevels as level (level)}
					<span class="flex items-center gap-1.5">
						<span class="h-2.5 w-4 rounded-full {levelBadgeClass[level]}"></span>{level}
					</span>
				{/each}
			</div>
			{#each rows as row (row.name)}
				<h3
					data-reveal
					class="font-space-mono flex items-center gap-2 text-sm font-bold tracking-tighter whitespace-nowrap max-sm:mt-3 max-sm:first:mt-0 sm:h-6"
				>
					<row.icon class="text-primary size-4 shrink-0" />{row.name}
				</h3>
				<ul data-reveal class="flex flex-wrap gap-1.5" aria-label="{row.name} skills">
					{#each row.items as item (item.tag)}
						<li>
							<Badge
								variant="secondary"
								title={item.level}
								class={[levelBadgeClass[item.level ?? "familiar"], "flex items-center gap-1"]}
							>
								{#if item.icon}<item.icon />{/if}
								{item.tag}
							</Badge>
						</li>
					{/each}
				</ul>
			{/each}
		</div>
	</div>
</section>
