export type StoredTurn = {
	speaker: 'assessor' | 'candidate';
	action: string | null;
	hintLevel: number | null;
};

export type Progress = {
	phase: 'warmup' | 'question' | 'ended';
	questionIndex: number;
	hintsUsed: number;
	answersThisQuestion: number;
};

export function replay(turns: StoredTurn[]): Progress {
	let phase: Progress['phase'] = 'warmup';
	let questionIndex = 0;
	let hintsUsed = 0;
	let answersThisQuestion = 0;
	let prompts = 0;

	for (const turn of turns) {
		if (turn.speaker === 'candidate') {
			answersThisQuestion += 1;
			continue;
		}
		if (turn.action === 'end') {
			phase = 'ended';
			continue;
		}
		if (turn.action === 'give_hint') {
			hintsUsed = turn.hintLevel ?? hintsUsed;
			continue;
		}
		if (turn.action === 'next_question') {
			phase = 'question';
			prompts += 1;
			questionIndex = prompts - 1;
			hintsUsed = 0;
			answersThisQuestion = 0;
		}
	}

	return { phase, questionIndex, hintsUsed, answersThisQuestion };
}
