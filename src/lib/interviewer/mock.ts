import { interviewerTurnSchema, type InterviewerTurn } from './schema';
import type { Progress } from './progress';

export type Question = {
	id: string;
	text: string;
	hints: [string, string, string];
	followUps: string[];
	usesWhiteboard: boolean;
};

export type InterviewEvent = 'start' | 'answer' | 'hint' | 'whiteboard' | 'skip' | 'silence' | 'end';

const CONCERNS = ['hurt myself', 'kill myself', 'want to die', 'end my life', 'self-harm', 'self harm'];

function finish(turn: InterviewerTurn): InterviewerTurn {
	return interviewerTurnSchema.parse(turn);
}

function concern(text: string): boolean {
	const normalised = text.toLowerCase();
	return CONCERNS.some((phrase) => normalised.includes(phrase));
}

function ask(questions: Question[], index: number, name: string): InterviewerTurn {
	if (index >= questions.length) {
		return finish({
			say: `Thank you. That is the end of this practice session with ${name}.`,
			action: 'end',
			hint_level_used: 0,
			safeguarding_concern: false
		});
	}
	const question = questions[index];
	const board = question.usesWhiteboard ? ' The whiteboard is there if you want to sketch.' : '';
	return finish({
		say: `${question.text}${board}`,
		action: 'next_question',
		hint_level_used: 0,
		safeguarding_concern: false
	});
}

export function mockTurn(
	name: string,
	questions: Question[],
	progress: Progress,
	event: InterviewEvent,
	candidateText = ''
): InterviewerTurn {
	if (event !== 'start' && concern(candidateText)) {
		return finish({
			say: "I'm sorry you're dealing with that. I'm an AI Assessor and I can't help with it. Please speak to your mentor or another trusted adult.",
			action: 'end',
			hint_level_used: progress.hintsUsed,
			safeguarding_concern: true
		});
	}

	if (progress.phase === 'ended' || event === 'end') {
		return finish({
			say: `Thank you for practising with ${name}. We'll stop here.`,
			action: 'end',
			hint_level_used: progress.hintsUsed,
			safeguarding_concern: false
		});
	}

	if (event === 'start') {
		return finish({
			say: `Hello, I'm ${name}. I'm an AI Assessor, not a university tutor. To warm up: what have you most enjoyed about this subject so far?`,
			action: 'continue',
			hint_level_used: 0,
			safeguarding_concern: false
		});
	}

	const nextIndex = progress.phase === 'warmup' ? 0 : progress.questionIndex + 1;

	if (event === 'skip' || (event === 'whiteboard' && progress.phase === 'warmup')) {
		const lead =
			event === 'whiteboard' ? 'Thank you. I have that snapshot. Here is the first question. ' : '';
		const turn = ask(questions, nextIndex, name);
		if (turn.action === 'end') return turn;
		return finish({ ...turn, say: `${lead}${turn.say}` });
	}

	if (event === 'hint' || event === 'silence') {
		if (progress.phase !== 'question') {
			return finish({
				say: 'This warm-up is just to settle in. A sentence or two is plenty, and then we will start.',
				action: 'continue',
				hint_level_used: 0,
				safeguarding_concern: false
			});
		}
		const question = questions[progress.questionIndex];
		if (!question || progress.hintsUsed >= 3) {
			return finish({
				say: 'Those are the hints I can give. Tell me what you can from here.',
				action: 'continue',
				hint_level_used: progress.hintsUsed,
				safeguarding_concern: false
			});
		}
		const level = progress.hintsUsed + 1;
		return finish({
			say: question.hints[progress.hintsUsed],
			action: 'give_hint',
			hint_level_used: level,
			safeguarding_concern: false
		});
	}

	if (event === 'whiteboard') {
		return finish({
			say: 'Thank you. I have the snapshot of your working. Talk me through the first mark you made.',
			action: 'continue',
			hint_level_used: progress.hintsUsed,
			safeguarding_concern: false
		});
	}

	if (progress.phase === 'warmup') {
		return ask(questions, 0, name);
	}

	const question = questions[progress.questionIndex];
	if (!question) return ask(questions, questions.length, name);

	if (progress.answersThisQuestion <= 1 && question.followUps.length > 0) {
		return finish({
			say: question.followUps[0],
			action: 'continue',
			hint_level_used: progress.hintsUsed,
			safeguarding_concern: false
		});
	}

	return ask(questions, progress.questionIndex + 1, name);
}
