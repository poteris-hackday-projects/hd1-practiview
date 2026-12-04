<script lang="ts">
	let canvas = $state<HTMLCanvasElement | null>(null);
	let tool = $state<'pen' | 'eraser' | 'line' | 'text'>('pen');
	let textDraft = $state('');
	let textAt = $state<{ x: number; y: number } | null>(null);
	let drawing = false;
	let start = { x: 0, y: 0 };
	let snapshot: ImageData | null = null;

	function context() {
		const current = canvas;
		if (!current) throw new Error('The whiteboard is not ready.');
		const ctx = current.getContext('2d');
		if (!ctx) throw new Error('The whiteboard is not ready.');
		return { current, ctx };
	}

	function resize() {
		const current = canvas;
		if (!current) return;
		const rect = current.getBoundingClientRect();
		const ratio = window.devicePixelRatio || 1;
		const nextWidth = Math.max(1, Math.round(rect.width * ratio));
		const nextHeight = Math.max(1, Math.round(rect.height * ratio));
		if (current.width === nextWidth && current.height === nextHeight) return;
		const previous = document.createElement('canvas');
		previous.width = current.width;
		previous.height = current.height;
		previous.getContext('2d')?.drawImage(current, 0, 0);
		current.width = nextWidth;
		current.height = nextHeight;
		const ctx = current.getContext('2d');
		if (!ctx) return;
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, current.width, current.height);
		ctx.drawImage(previous, 0, 0, current.width, current.height);
	}

	function point(event: PointerEvent) {
		const current = canvas;
		if (!current) return { x: 0, y: 0 };
		const rect = current.getBoundingClientRect();
		const ratio = current.width / rect.width;
		return { x: (event.clientX - rect.left) * ratio, y: (event.clientY - rect.top) * ratio };
	}

	function remember() {
		const { current, ctx } = context();
		snapshot = ctx.getImageData(0, 0, current.width, current.height);
	}

	function undo() {
		if (!snapshot) return;
		const { ctx } = context();
		ctx.putImageData(snapshot, 0, 0);
		snapshot = null;
	}

	function clearPage() {
		remember();
		const { current, ctx } = context();
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, current.width, current.height);
	}

	function down(event: PointerEvent) {
		if (tool === 'text') {
			textAt = point(event);
			textDraft = '';
			return;
		}
		remember();
		drawing = true;
		start = point(event);
		canvas?.setPointerCapture(event.pointerId);
		const { ctx } = context();
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.lineWidth = tool === 'eraser' ? 28 : 4;
		ctx.strokeStyle = '#1c2430';
		ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
		ctx.beginPath();
		ctx.moveTo(start.x, start.y);
	}

	function move(event: PointerEvent) {
		if (!drawing || tool === 'text') return;
		const { current, ctx } = context();
		const next = point(event);
		if (tool === 'line' && snapshot) {
			ctx.putImageData(snapshot, 0, 0);
			ctx.beginPath();
			ctx.moveTo(start.x, start.y);
			ctx.lineTo(next.x, next.y);
			ctx.stroke();
			return;
		}
		ctx.lineTo(next.x, next.y);
		ctx.stroke();
		if (!current) return;
	}

	function up() {
		drawing = false;
		const { ctx } = context();
		ctx.globalCompositeOperation = 'source-over';
	}

	function commitText() {
		if (!textAt || !textDraft.trim()) {
			textAt = null;
			return;
		}
		remember();
		const { ctx } = context();
		ctx.globalCompositeOperation = 'source-over';
		ctx.fillStyle = '#1c2430';
		ctx.font = '32px Segoe UI, sans-serif';
		ctx.fillText(textDraft, textAt.x, textAt.y);
		textAt = null;
		textDraft = '';
	}

	export function exportImage(): Promise<Blob> {
		const { current } = context();
		const longest = Math.max(current.width, current.height);
		const scale = Math.min(1, 1024 / longest);
		const out = document.createElement('canvas');
		out.width = Math.max(1, Math.round(current.width * scale));
		out.height = Math.max(1, Math.round(current.height * scale));
		const ctx = out.getContext('2d');
		if (!ctx) return Promise.reject(new Error('The whiteboard is not ready.'));
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, out.width, out.height);
		ctx.drawImage(current, 0, 0, out.width, out.height);
		return new Promise((resolve, reject) => {
			out.toBlob(
				(blob) => (blob ? resolve(blob) : reject(new Error('The snapshot could not be made.'))),
				'image/webp',
				0.8
			);
		});
	}

	$effect(() => {
		resize();
		const observer = new ResizeObserver(() => resize());
		if (canvas) observer.observe(canvas);
		return () => observer.disconnect();
	});
</script>

<div class="tools">
	<button type="button" aria-pressed={tool === 'pen'} onclick={() => (tool = 'pen')}>Pen</button>
	<button type="button" aria-pressed={tool === 'eraser'} onclick={() => (tool = 'eraser')}>Eraser</button>
	<button type="button" aria-pressed={tool === 'line'} onclick={() => (tool = 'line')}>Line</button>
	<button type="button" aria-pressed={tool === 'text'} onclick={() => (tool = 'text')}>Text</button>
	<button type="button" onclick={undo}>Undo</button>
	<button type="button" onclick={clearPage}>Clear page</button>
</div>

<canvas bind:this={canvas} class="board-canvas" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}></canvas>

{#if textAt}
	<form class="text-entry" onsubmit={(event) => { event.preventDefault(); commitText(); }}>
		<label>Text on the whiteboard <input bind:value={textDraft} /></label>
		<button type="submit">Place text</button>
	</form>
{/if}

<style>
	.text-entry {
		display: flex;
		gap: 0.5rem;
		align-items: end;
		padding: 0 1rem 0.8rem;
	}
	.text-entry input { margin-left: 0.4rem; }
</style>
