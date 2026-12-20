<script lang="ts">
	import { scrollThumb } from "#lib/scroll-thumb.js";
	import { staggerReveal } from "#lib/animations.js";
	import SkillCard from "#lib/components/skill-card.svelte";
	import type { Skill } from "#lib/types.js";
	import IconAccountGroup from "~icons/mdi/account-group";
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
	import IconRadix from "~icons/simple-icons/radixui";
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
	import IconZod from "~icons/simple-icons/zod";

	const skills = $state<Array<Skill>>([
		{
			name: "Languages",
			icon: IconCodeBraces,
			items: [
				{ tag: "Go", colour: "go", icon: IconGO },
				{ tag: "C#", colour: "purple", icon: IconCSharp },
				{ tag: "TypeScript", colour: "blue", icon: IconTypeScript },
				{ tag: "JavaScript", colour: "yellow", icon: IconJavaScript },
				{ tag: "Python", colour: "dark_blue", icon: IconPython },
				{ tag: "SQL", colour: "sky", icon: IconDatabase },
				{ tag: "HTML", colour: "orange", icon: IconHTML5 },
				{ tag: "CSS", colour: "blue", icon: IconCSS3 }
			]
		},
		{
			name: "Frameworks & Libraries",
			icon: IconLayersTriple,
			items: [
				{ tag: "React", colour: "blue_light", icon: IconReact },
				{ tag: "Next.js", colour: "black", icon: IconNext },
				{ tag: "SvelteKit", colour: "orange", icon: IconSvelte },
				{ tag: "React Native", colour: "blue_light", icon: IconReact },
				{ tag: "Expo", colour: "black", icon: IconExpo },
				{ tag: "ASP.NET Core", colour: "purple", icon: IconDotNet },

				{ tag: "FastAPI", colour: "emerald", icon: IconFastAPI },

				{ tag: "MCP", colour: "neutral", icon: IconMCP },
				{ tag: "LangChain", colour: "emerald", icon: IconLangChain },

				{ tag: "Zod", colour: "blue_deep", icon: IconZod },

				{ tag: "Mapbox GL JS", colour: "blue", icon: IconMapbox },
				{ tag: "Unity", colour: "neutral", icon: IconUnity }
			]
		},
		{
			name: "Databases",
			icon: IconDatabase,
			items: [
				{ tag: "PostgreSQL", colour: "sky", icon: IconPostgres },
				{ tag: "SQLite", colour: "sky", icon: IconSQLite },
				{ tag: "Redis", colour: "red", icon: IconRedis },
				{ tag: "MongoDB", colour: "green", icon: IconMongoDB }
			]
		},
		{
			name: "Tools & Platforms",
			icon: IconToolbox,
			items: [
				{ tag: "Git", colour: "orange", icon: IconGit },
				{ tag: "GitHub Actions", colour: "blue", icon: IconGitHubActions },
				{ tag: "Docker", colour: "blue_deep", icon: IconDocker },
				{ tag: "Google Cloud", colour: "yellow", icon: IconGoogleCloud },
				{ tag: "Vercel", colour: "black", icon: IconVercel },
				{ tag: "Railway", colour: "purple", icon: IconRailway }
			]
		},
		{
			name: "Design & UI",
			icon: IconPalette,
			items: [
				{ tag: "Figma", colour: "purple", icon: IconFigma },
				{ tag: "Tailwind CSS", colour: "cyan", icon: IconTailwind },
				{ tag: "shadcn/ui", colour: "black", icon: IconShadcn },
				{ tag: "Responsive Design", colour: "green" }
			]
		},
		{
			name: "Soft Skills",
			icon: IconAccountGroup,
			items: [
				{ tag: "Problem Solving", colour: "green" },
				{ tag: "Teamwork", colour: "purple" },
				{ tag: "Communication", colour: "blue" },
				{ tag: "Code Review", colour: "indigo" },
				{ tag: "Adaptability", colour: "teal" },
				{ tag: "Time Management", colour: "amber" },
				{ tag: "Ownership", colour: "orange" },
				{ tag: "Attention to Detail", colour: "cyan" },
				{ tag: "Fast Learner", colour: "emerald" }
			]
		}
	]);
</script>

<section
	use:staggerReveal
	use:scrollThumb
	class="to-primary from-background bg-background no-scrollbar grid h-auto max-h-[500px] w-full grid-cols-1 gap-3 overflow-auto rounded-3xl p-2 md:grid-cols-2"
>
	{#each skills as skill}
		<div class="inline-block w-full break-inside-avoid">
			<SkillCard {skill} />
		</div>
	{/each}
</section>
