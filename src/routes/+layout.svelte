<script lang="ts">
	import '../app.css';
	let { data, children } = $props();
</script>

<header class="topbar">
	<a class="wordmark" href="/">PractiView</a>
	<div>
		{#if data.profile}
			<span class="who">{data.profile.displayName}</span>
			<form method="POST" action="/?/signout" style="display:inline">
				<button class="btn secondary" type="submit">Sign out</button>
			</form>
		{/if}
	</div>
</header>

{@render children()}
