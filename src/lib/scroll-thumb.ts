/**
 * Replaces a container's native scrollbar with a thin thumb drawn in its right padding.
 *
 * A native scrollbar steals width from the content (and only some of the time, depending on the
 * OS setting and whether the content currently overflows), which breaks the even padding the
 * nested corner radii depend on. The thumb lives in the parent, outside the scroll container,
 * so it never takes space and doesn't jitter with the scrolled content.
 *
 * It also fades the top and bottom edges while there's more content hidden past them.
 *
 * Pair with the `no-scrollbar` utility on the same element.
 */
const THUMB_WIDTH = 4;
const MIN_THUMB = 28;
const SHADE_HEIGHT = 44;
// How far (px) you scroll before an edge shade is fully dark: it follows the scroll, never animates
const SHADE_RAMP = 32;

export function scrollThumb(node: HTMLElement) {
	const parent = node.parentElement;
	if (!parent) return {};

	if (getComputedStyle(parent).position === "static") parent.style.position = "relative";

	const thumb = document.createElement("div");
	thumb.setAttribute("aria-hidden", "true");
	Object.assign(thumb.style, {
		position: "absolute",
		width: `${THUMB_WIDTH}px`,
		borderRadius: "9999px",
		background: "rgb(118 131 214 / 0.3)",
		cursor: "pointer",
		touchAction: "none",
		display: "none",
		zIndex: "2"
	});

	const background = getComputedStyle(node).backgroundColor;
	const radius = parseFloat(getComputedStyle(node).borderTopRightRadius) || 0;
	const shades = (["top", "bottom"] as const).map((edge) => {
		const shade = document.createElement("div");
		shade.setAttribute("aria-hidden", "true");
		Object.assign(shade.style, {
			position: "absolute",
			height: `${SHADE_HEIGHT}px`,
			pointerEvents: "none",
			display: "none",
			zIndex: "1",
			background: `linear-gradient(to ${edge === "top" ? "bottom" : "top"}, ${background}, transparent)`,
			// Match the container's corners so the shade never spills past them
			borderRadius: edge === "top" ? `${radius}px ${radius}px 0 0` : `0 0 ${radius}px ${radius}px`
		});
		parent.appendChild(shade);
		return shade;
	});
	parent.appendChild(thumb);

	let dragging = false;
	let hovering = false;

	function paint() {
		thumb.style.background = `rgb(118 131 214 / ${dragging || hovering ? 0.55 : 0.3})`;
	}

	function geometry() {
		// Keep the track inside the straight part of the edge, clear of the rounded corners
		const pad = Math.max(radius, parseFloat(getComputedStyle(node).paddingTop) || 0);
		const track = node.clientHeight - pad * 2;
		const range = node.scrollHeight - node.clientHeight;
		const height = Math.max(MIN_THUMB, (track * node.clientHeight) / node.scrollHeight);
		return { pad, track, range, height };
	}

	function update() {
		const { pad, track, range, height } = geometry();
		if (range <= 1 || track <= height) {
			thumb.style.display = "none";
			for (const shade of shades) shade.style.display = "none";
			return;
		}

		const [top, bottom] = shades;
		for (const shade of shades) {
			shade.style.display = "block";
			shade.style.left = `${node.offsetLeft}px`;
			shade.style.width = `${node.offsetWidth}px`;
		}
		top.style.top = `${node.offsetTop}px`;
		top.style.opacity = `${Math.min(1, node.scrollTop / SHADE_RAMP)}`;
		bottom.style.top = `${node.offsetTop + node.offsetHeight - SHADE_HEIGHT}px`;
		bottom.style.opacity = `${Math.min(1, (range - node.scrollTop) / SHADE_RAMP)}`;

		const gutter = parseFloat(getComputedStyle(node).paddingRight) || 0;
		const progress = node.scrollTop / range;
		thumb.style.display = "block";
		thumb.style.height = `${height}px`;
		thumb.style.top = `${node.offsetTop + pad + (track - height) * progress}px`;
		thumb.style.left = `${node.offsetLeft + node.offsetWidth - (gutter + THUMB_WIDTH) / 2}px`;
	}

	let startY = 0;
	let startScroll = 0;

	function onPointerDown(event: PointerEvent) {
		event.preventDefault();
		dragging = true;
		startY = event.clientY;
		startScroll = node.scrollTop;
		thumb.setPointerCapture(event.pointerId);
		paint();
	}

	function onPointerMove(event: PointerEvent) {
		if (!dragging) return;
		const { track, range, height } = geometry();
		node.scrollTop = startScroll + ((event.clientY - startY) / (track - height)) * range;
	}

	function onPointerUp(event: PointerEvent) {
		dragging = false;
		if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
		paint();
	}

	function onEnter() {
		hovering = true;
		paint();
	}

	function onLeave() {
		hovering = false;
		paint();
	}

	node.addEventListener("scroll", update, { passive: true });
	// Transforms (staggerReveal's slide-up) add scroll overflow without resizing anything, so the
	// ResizeObserver never sees it go away again
	node.addEventListener("revealend", update);
	thumb.addEventListener("pointerdown", onPointerDown);
	thumb.addEventListener("pointermove", onPointerMove);
	thumb.addEventListener("pointerup", onPointerUp);
	thumb.addEventListener("pointercancel", onPointerUp);
	thumb.addEventListener("pointerenter", onEnter);
	thumb.addEventListener("pointerleave", onLeave);

	// Content height changes (images loading, cards revealing) don't resize the container itself
	const resizeObserver = new ResizeObserver(update);
	function observeChildren() {
		resizeObserver.disconnect();
		resizeObserver.observe(node);
		for (const child of node.children) resizeObserver.observe(child);
	}
	observeChildren();
	// Swapped-out content (tabs, filters, expanding rows) changes scrollHeight with no resize
	const mutationObserver = new MutationObserver(() => {
		observeChildren();
		update();
	});
	mutationObserver.observe(node, { childList: true, subtree: true });
	update();

	return {
		destroy() {
			node.removeEventListener("scroll", update);
			node.removeEventListener("revealend", update);
			resizeObserver.disconnect();
			mutationObserver.disconnect();
			thumb.remove();
			for (const shade of shades) shade.remove();
		}
	};
}
