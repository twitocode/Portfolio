import type { Component } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export type SkillLevel = "daily" | "comfortable" | "familiar";

export type StackItem = {
	colour: string;
	tag: string;
	icon?: Component<SvelteHTMLElements["svg"]>;
	/** How well you know it; the skills page shades badges by this */
	level?: SkillLevel;
};

export type LinkItem = {
	url: string;
	alt: string;
	icon?: Component<SvelteHTMLElements["svg"]>;
};

export type Project = {
	title: string;
	summary: string;
	image: string;
	stack: StackItem[];
	status: "completed" | "in-progress";
	links: LinkItem[];
};

export type Hackathon = {
	name: string;
	imageUrl: string;
	location: string;
	date: string;
	points: Point[];
	devpostLink: string;
};

export type Experience = {
	title: string;
	organization: string;
	imageUrl: string;
	startDate: string;
	points: Point[];
	endDate?: string;
	links?: LinkItem[];
};

export type Point = {
	content: string;
	children?: Point[];
};
export type Education = {
	name: string;
	startDate: string;
	graduationDate: string;
	points: Point[];
	program?: string;
	imageUrl: string;
};

export type Skill = {
	name: string;
	icon: Component<SvelteHTMLElements["svg"]>;
	items: StackItem[];
};
