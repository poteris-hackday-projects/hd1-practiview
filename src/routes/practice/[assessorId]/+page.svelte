<script lang="ts">
	let { data, form } = $props();
	let mic = $state('');
	let speaker = $state('');

	async function testMic() {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			stream.getTracks().forEach((track) => track.stop());
			mic = 'Microphone is working. Audio is not stored.';
		} catch {
			mic = 'The microphone is unavailable. You can type your answers instead.';
		}
	}

	function testSpeaker() {
		if (!('speechSynthesis' in window)) {
			speaker = 'This browser has no speaker voice. Captions will still show the words.';
			return;
		}
		const utterance = new SpeechSynthesisUtterance(
			'This is a speaker check. You are about to practise with an AI Assessor.'
		);
		utterance.lang = 'en-GB';
		speechSynthesis.cancel();
		speechSynthesis.speak(utterance);
		speaker = 'Playing a short sample.';
	}
</script>

<svelte:head><title>Before you start · PractiView</title></svelte:head>

<main class="check">
	<p class="meta">Practice session</p>
	<h1>Practise with {data.assessor.name}</h1>
	<p class="lede">{data.assessor.university} · {data.assessor.subject} · {data.assessor.durationMin} minutes. Made by {data.assessor.mentorName}.</p>
	<section class="notice">
		<p>Your camera stays off. Only the AI Assessor is on screen.</p>
		<p>
			You're talking to an AI interviewer created by your mentor. It can make mistakes. Your audio is
			converted to text and is not stored as audio. Some browsers send speech to their provider's servers.
		</p>
	</section>
	<div class="actions" style="margin: 1rem 0">
		<button class="btn secondary" type="button" onclick={testMic}>Test microphone</button>
		<button class="btn secondary" type="button" onclick={testSpeaker}>Test speaker</button>
	</div>
	{#if mic}<p>{mic}</p>{/if}
	{#if speaker}<p>{speaker}</p>{/if}
	<form method="POST" action="?/start">
		<label>
			<input type="checkbox" name="acknowledged" value="yes" required />
			I understand I am talking to an AI Assessor.
		</label>
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<p><button class="btn" type="submit">Start practice session</button></p>
	</form>
</main>
