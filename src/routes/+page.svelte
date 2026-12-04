<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
</script>

<svelte:head><title>PractiView</title></svelte:head>

<main class="page hero">
	<p class="meta">Practice interviews with an AI Assessor</p>
	<h1>Practise the interview before the day.</h1>
	<p class="lede">
		PractiView lets a student practise a university admissions interview with an AI Assessor made by a
		mentor. This demo uses made-up people only. No email is sent.
	</p>
	<div class="faces" aria-hidden="true">
		<Avatar avatarId="illustrated-ada" />
		<Avatar avatarId="illustrated-noor" />
	</div>
	<div class="actions">
		<form method="POST" action="?/mentee">
			<button class="btn" type="submit">Try the demo</button>
		</form>
		<form method="POST" action="?/mentor">
			<button class="btn secondary" type="submit">Try the demo as a mentor</button>
		</form>
	</div>
	<p class="meta">Try the demo signs you in as Sam Okonkwo. The mentor demo is Jordan Adeyemi, and those sessions are labelled as tests.</p>
</main>
