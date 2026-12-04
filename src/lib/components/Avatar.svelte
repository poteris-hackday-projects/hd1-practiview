<script lang="ts">
	let {
		avatarId,
		speaking = false
	}: {
		avatarId: string;
		speaking?: boolean;
	} = $props();

	const tone = $derived(
		avatarId.includes('noor')
			? { skin: '#d9a06a', hair: '#2a211c', cloth: '#b84324', accent: '#f2d7b5' }
			: { skin: '#c68642', hair: '#1d1a17', cloth: '#0c5c5c', accent: '#f0c7a0' }
	);
</script>

<div class="figure" class:speaking>
	<svg viewBox="0 0 200 220" role="img" aria-label="Illustrated AI Assessor">
		<rect width="200" height="220" fill={tone.accent} />
		<ellipse cx="100" cy="168" rx="62" ry="36" fill={tone.cloth} />
		<circle cx="100" cy="92" r="48" fill={tone.skin} />
		<path d="M58 88c6-40 28-58 42-58s36 18 42 58c-14 8-28 10-42 10s-28-2-42-10z" fill={tone.hair} />
		<circle cx="84" cy="96" r="4" fill="#1c2430" />
		<circle cx="116" cy="96" r="4" fill="#1c2430" />
		<path class="mouth" d="M88 122c8 10 16 10 24 0" fill="none" stroke="#1c2430" stroke-width="3" stroke-linecap="round" />
		<circle cx="74" cy="108" r="7" fill="#e7b4a0" opacity="0.7" />
		<circle cx="126" cy="108" r="7" fill="#e7b4a0" opacity="0.7" />
	</svg>
</div>

<style>
	.figure { width: min(100%, 280px); }
	svg { display: block; width: 100%; height: auto; }
</style>
