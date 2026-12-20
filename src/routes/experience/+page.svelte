<script lang="ts">
	import Timeline from "#lib/components/timeline.svelte";
	import { entries } from "#lib/data/history.js";
	import { scrollThumb } from "#lib/scroll-thumb.js";
</script>

<section
	use:scrollThumb
	class="bg-background no-scrollbar h-auto max-h-[500px] w-full overflow-auto rounded-3xl p-2 pt-3"
>
	<Timeline entries={entries.experience} />
</section>
