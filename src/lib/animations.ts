import { gsap } from "gsap";

const SCRAMBLE_GLYPHS = "·:*+°/~abcdefghijklmnopqrstuvwxyz";

let initialLoadComplete = false;

export function markInitialLoadComplete() {
	initialLoadComplete = true;
}

/** Wait out the page slide-in on client navigation; nothing to wait for on first load */
export function pageRevealDelay() {
	// The page slides closed for 0.4s before the next one opens (see +layout.svelte)
	return initialLoadComplete ? 0.42 : 0;
}

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

export interface StaggerRevealOptions {
	selector?: string;
	y?: number;
	duration?: number;
	stagger?: number;
	delay?: number;
}

export function staggerReveal(node: HTMLElement, options: StaggerRevealOptions = {}) {
	if (prefersReducedMotion()) return {};

	const {
		selector = ":scope > *",
		y = 10,
		duration = 0.22,
		stagger = 0.04,
		delay = pageRevealDelay()
	} = options;

	const ctx = gsap.context(() => {
		const targets = node.querySelectorAll(selector);
		if (targets.length === 0) return;

		gsap.from(targets, {
			y,
			opacity: 0,
			duration,
			stagger,
			delay,
			ease: "power2.out",
			clearProps: "transform,opacity",
			// The y offset briefly pushes content past the padding; let scrollThumb re-measure
			onComplete: () => {
				node.dispatchEvent(new CustomEvent("revealend", { bubbles: true }));
			}
		});
	}, node);

	return {
		destroy() {
			ctx.revert();
		}
	};
}

export function scrambleText(
	targetText: string,
	onUpdateText: (text: string) => void,
	duration = 0.18
): gsap.core.Tween | null {
	if (prefersReducedMotion()) {
		onUpdateText(targetText);
		return null;
	}

	const state = { progress: 0 };
	const length = targetText.length;

	return gsap.to(state, {
		progress: 1,
		duration,
		ease: "none",
		onUpdate() {
			const revealed = Math.floor(state.progress * length);
			let output = "";
			for (let i = 0; i < length; i++) {
				const ch = targetText[i];
				if (i < revealed || ch === " ") {
					output += ch;
				} else {
					output += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
				}
			}
			onUpdateText(output);
		},
		onComplete() {
			onUpdateText(targetText);
		}
	});
}

/**
 * Pins an element's transform-origin to the visual center of its glyph ink, not its
 * line box. Text glyphs (✿, ⋆, …) sit off-center inside their box because of font
 * ascent/descent and fallback-font metrics, so rotating around the box center wobbles.
 */
export function centerOriginOnInk(el: HTMLElement): () => void {
	if (typeof window === "undefined") return () => {};

	const canvasCtx = document.createElement("canvas").getContext("2d");
	if (getComputedStyle(el).position === "static") el.style.position = "relative";

	const update = () => {
		const text = el.textContent ?? "";
		if (!canvasCtx || !text.trim()) return;

		const style = getComputedStyle(el);
		canvasCtx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		const m = canvasCtx.measureText(text);
		if (!m.actualBoundingBoxAscent && !m.actualBoundingBoxRight) return;

		// Zero-size baseline marker at the start of the text; offsets ignore transforms
		const marker = document.createElement("span");
		marker.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
		el.prepend(marker);
		const startX = marker.offsetLeft;
		const baselineY = marker.offsetTop;
		marker.remove();

		const x = startX + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
		const y = baselineY + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
		gsap.set(el, { transformOrigin: `${x}px ${y}px` });
	};

	update();
	document.fonts?.ready.then(update);
	const observer = new ResizeObserver(update);
	observer.observe(el);

	return () => observer.disconnect();
}
