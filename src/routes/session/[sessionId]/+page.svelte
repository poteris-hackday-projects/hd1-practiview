<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Avatar from '#lib/components/Avatar.svelte';
	import Whiteboard from '#lib/components/Whiteboard.svelte';

	let { data, form } = $props();
	let draft = $state('');
	let recording = $state(false);
	let speaking = $state(false);
	let captionsOpen = $state(true);
	let busy = $state(false);
	let speechNote = $state('');
	let board: { exportImage: () => Promise<Blob> } | null = $state(null);
	let spokenId = '';
	let spaceHeld = false;
	let recognition: { stop: () => void } | null = null;

	type Rec = {
		lang: string;
		continuous: boolean;
		interimResults: boolean;
		start: () => void;
		stop: () => void;
		onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
		onend: (() => void) | null;
		onerror: (() => void) | null;
	};

	const ended = $derived(Boolean(data.session.endedAt) || data.progress.phase === 'ended');
	const lastAssessor = $derived([...data.turns].reverse().find((turn) => turn.speaker === 'assessor'));
	const questionLabel = $derived(
		data.progress.phase === 'question'
			? `Question ${data.progress.questionIndex + 1} of ${data.questionCount}`
			: 'Warm-up'
	);

	function recognitionCtor() {
		const host = window as Window & {
			SpeechRecognition?: new () => Rec;
			webkitSpeechRecognition?: new () => Rec;
		};
		return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
	}

	function speak(text: string) {
		if (!('speechSynthesis' in window)) return;
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = data.session.voice || 'en-GB';
		utterance.onstart = () => (speaking = true);
		utterance.onend = () => (speaking = false);
		utterance.onerror = () => (speaking = false);
		speechSynthesis.cancel();
		speechSynthesis.speak(utterance);
	}

	function stopRecord() {
		recognition?.stop();
		recording = false;
	}

	function startRecord() {
		const Ctor = recognitionCtor();
		if (!Ctor) {
			speechNote = 'Speech recognition is not available in this browser. Type your answer instead.';
			return;
		}
		const rec = new Ctor();
		rec.lang = 'en-GB';
		rec.continuous = true;
		rec.interimResults = true;
		rec.onresult = (event) => {
			let text = '';
			for (let index = 0; index < event.results.length; index += 1) {
				text += event.results[index][0]?.transcript ?? '';
			}
			draft = text;
		};
		rec.onend = () => (recording = false);
		rec.onerror = () => (recording = false);
		recognition = rec;
		rec.start();
		recording = true;
		speechNote = '';
	}

	function toggleRecord() {
		if (recording) stopRecord();
		else startRecord();
	}

	function onKeydown(event: KeyboardEvent) {
		if (ended || event.code !== 'Space' || event.repeat) return;
		const tag = (event.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
		event.preventDefault();
		spaceHeld = true;
		if (!recording) startRecord();
	}

	function onKeyup(event: KeyboardEvent) {
		if (event.code !== 'Space' || !spaceHeld) return;
		spaceHeld = false;
		if (recording) stopRecord();
	}

	async function submitBoard() {
		if (!board || ended) return;
		busy = true;
		try {
			const blob = await board.exportImage();
			const body = new FormData();
			body.set('snapshot', blob, 'board.webp');
			await fetch('?/done', { method: 'POST', body });
			await invalidateAll();
		} finally {
			busy = false;
		}
	}

	$effect(() => {
		const turn = lastAssessor;
		if (!turn || turn.id === spokenId) return;
		spokenId = turn.id;
		speak(turn.text);
	});

	$effect(() => {
		if (ended || recording) return;
		const turnId = lastAssessor?.id ?? '';
		const timer = window.setTimeout(() => {
			if (!turnId) return;
			void fetch('?/silence', { method: 'POST', body: new URLSearchParams() }).then(() => invalidateAll());
		}, 60_000);
		return () => window.clearTimeout(timer);
	});
</script>

<svelte:head><title>{data.session.assessorName} · PractiView</title></svelte:head>
<svelte:window onkeydown={onKeydown} onkeyup={onKeyup} />

<section class="room">
	<div class="avatar-tile">
		<p class="badge">AI Assessor</p>
		{#if data.session.isTest}<p class="test-flag">Test session</p>{/if}
		<Avatar avatarId={data.session.avatarId} {speaking} />
		<p class="avatar-name">{data.session.assessorName}</p>
	</div>

	<section class="board-wrap">
		<div class="question-strip">
			<strong>{questionLabel}</strong>
			<p>{data.question?.text ?? lastAssessor?.text}</p>
			{#if data.question?.usesWhiteboard}<p class="meta">This question uses the whiteboard.</p>{/if}
		</div>
		<Whiteboard bind:this={board} />
	</section>

	<section class="captions">
		<h2>
			<button class="ghost" type="button" onclick={() => (captionsOpen = !captionsOpen)}>
				{captionsOpen ? 'Hide captions' : 'Show captions'}
			</button>
		</h2>
		{#if captionsOpen}
			{#each data.turns.filter((turn) => turn.speaker === 'assessor') as turn (turn.id)}
				<p>{turn.text}</p>
			{/each}
		{/if}
	</section>

	<div class="controls">
		<button class="record" type="button" onclick={toggleRecord} disabled={ended || busy}>
			{recording ? 'Stop' : 'Record'}
		</button>
		<form method="POST" action="?/answer" use:enhance class="answer">
			<label for="answer">Type your answer</label>
			<textarea id="answer" name="text" bind:value={draft} disabled={ended}></textarea>
			<button class="btn" type="submit" disabled={ended || busy}>Send answer</button>
		</form>
		<button class="btn" type="button" onclick={submitBoard} disabled={ended || busy}>Done</button>
		<form method="POST" action="?/hint" use:enhance>
			<button type="submit" disabled={ended || busy}>A bit stuck…</button>
		</form>
		<form method="POST" action="?/skip" use:enhance>
			<button type="submit" disabled={ended || busy}>Skip</button>
		</form>
		<form method="POST" action="?/end" use:enhance>
			<button type="submit" disabled={ended || busy}>End</button>
		</form>
	</div>

	{#if speechNote || form?.error}<p class="error" style="grid-column: 1 / -1">{speechNote || form?.error}</p>{/if}
	{#if data.session.safeguardingFlag}
		<p class="notice" style="grid-column: 1 / -1">Please speak to your mentor or another trusted adult. This AI Assessor cannot help with that.</p>
	{/if}

	<section class="transcript">
		<h2>{ended ? 'Practice session ended' : 'Transcript'}</h2>
		{#each data.turns as turn (turn.id)}
			<p><strong>{turn.speaker === 'assessor' ? 'AI Assessor' : 'You'}:</strong> {turn.text}</p>
		{/each}
		{#if data.snapshots.length}
			<div class="shots">
				{#each data.snapshots as shot (shot.id)}
					<img src="/snapshots/{shot.id}" alt="Whiteboard snapshot" />
				{/each}
			</div>
		{/if}
		{#if ended}<p><a class="btn" href="/library">Back to AI Assessors</a></p>{/if}
	</section>
</section>
