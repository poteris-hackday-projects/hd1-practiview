<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	let { data } = $props();

	const labels: Record<string, string> = {
		technical: 'Technical',
		personal_statement: 'Personal statement',
		general: 'General'
	};
</script>

<svelte:head><title>AI Assessors · PractiView</title></svelte:head>

<main class="page">
	<h1>{data.profile?.role === 'mentor' ? 'Your AI Assessors' : 'AI Assessors shared with you'}</h1>
	<p class="lede">Sessions used today: {data.used} of {data.limit}.</p>
	<div class="card-grid">
		{#each data.assessors as assessor (assessor.id)}
			<article class="card">
				<Avatar avatarId={assessor.avatarId} />
				<h2>{assessor.name}</h2>
				<p class="meta">
					{assessor.university} · {assessor.subject}<br />
					{labels[assessor.interviewType] ?? assessor.interviewType} · difficulty {assessor.difficulty} · {assessor.durationMin} min<br />
					Mentor: {assessor.mentorName}
				</p>
				<a class="btn" href="/practice/{assessor.id}">Practise</a>
			</article>
		{/each}
	</div>
</main>
