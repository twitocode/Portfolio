import type { Education, Experience, Hackathon, LinkItem, Point } from "#lib/types.js";
import IconGithub from "~icons/mdi/github";
import IconWeb from "~icons/mdi/web";
import IconLink from "~icons/mdi/link-variant";

export const experiences: Experience[] = [
	{
		title: "Software Developer",
		organization: "Google Developer Group",
		startDate: "Sept 2026",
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
		startDate: "Sept 2026",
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
];

export const schools: Education[] = [
	{
		name: "McMaster University",
		program: "Honours Computer Science & Minor in Statistics",
		startDate: "Sept 2025",
		graduationDate: "Present",
		imageUrl: "/education/mcmaster.png",
		points: [{ content: "GPA - 3.78" }]
	},
	{
		name: "Bishop Ryan Catholic Secondary School",
		startDate: "Sept 2021",
		graduationDate: "June 2025",
		imageUrl: "/education/bishop_ryan_css.png",
		points: [
			{ content: `HWCDSB Director's Award Winner` },
			{ content: "Computer Studies Grad-Award Winner" }
		]
	}
];

export const hackathons: Hackathon[] = [
	{
		name: "Machacks 2026",
		location: "Hamilton ON, Canada",
		imageUrl: "/hackathons/machacks-2026.png",
		date: "Mar 2026",
		points: [{ content: "Worked on the mobile app and Gemini API integrations" }],
		devpostLink: "https://devpost.com/software/toretto"
	},
	{
		name: "Deltahacks 12",
		location: "Hamilton ON, Canada",
		imageUrl: "/hackathons/deltahacks-2026.png",
		date: "Jan 2026",
		points: [{ content: "Worked on the React frontend and designed the project in Figma" }],
		devpostLink:
			"https://devpost.com/software/searchable-ai?ref_content=user-portfolio&ref_feature=in_progress"
	},
	{
		name: "Rythmhacks 2025",
		location: "Waterloo ON, Canada",
		imageUrl: "/hackathons/rythmhacks.png",
		date: "Nov 2025",
		points: [
			{ content: "Winner of Best Venture Track Award" },
			{ content: "Worked on the backend and AI implementation" },
			{ content: "Worked on the React Native mobile app" }
		],
		devpostLink:
			"https://devpost.com/software/stufyflow?ref_content=user-portfolio&ref_feature=in_progress"
	}
];

export type EntryKind = "experience" | "education" | "hackathon";

export interface Entry {
	id: string;
	kind: EntryKind;
	title: string;
	subtitle?: string;
	date: string;
	image: string;
	location?: string;
	points: string[];
	/** A point that reads as an award, pulled out so layouts can highlight it */
	award?: string;
	links: LinkItem[];
}

function flatten(points: Point[]): string[] {
	return points.flatMap((p) => [p.content, ...(p.children ? flatten(p.children) : [])]);
}

function splitAward(points: string[]) {
	const award = points.find((p) => /winner|award/i.test(p));
	return { award, points: points.filter((p) => p !== award) };
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const entries: Record<EntryKind, Entry[]> = {
	experience: experiences.map((e) => ({
		id: slug(e.organization),
		kind: "experience",
		title: e.organization,
		subtitle: e.title,
		date: `${e.startDate} – ${e.endDate ?? "Present"}`,
		image: e.imageUrl,
		points: flatten(e.points),
		links: e.links ?? []
	})),
	education: schools.map((s) => ({
		id: slug(s.name),
		kind: "education",
		title: s.name,
		subtitle: s.program,
		date: `${s.startDate} – ${s.graduationDate}`,
		image: s.imageUrl,
		points: flatten(s.points),
		links: []
	})),
	hackathon: hackathons.map((h) => ({
		id: slug(h.name),
		kind: "hackathon",
		title: h.name,
		date: h.date,
		image: h.imageUrl,
		location: h.location,
		...splitAward(flatten(h.points)),
		links: [{ url: h.devpostLink, alt: "Devpost", icon: IconLink }]
	}))
};
