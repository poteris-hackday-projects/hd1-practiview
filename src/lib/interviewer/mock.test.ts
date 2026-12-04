import { describe, expect, it } from 'vitest';
import { mockTurn, type Question } from './mock';
import { replay, type StoredTurn } from './progress';
import { interviewerTurnSchema } from './schema';

const questions: Question[] = [
	{
		id: 'q1',
		text: 'Sketch the flight.',
		hints: ['Hint one.', 'Hint two.', 'Hint three.'],
		followUps: ['Why that shape?'],
		usesWhiteboard: true
	},
	{
		id: 'q2',
		text: 'Why the gap?',
		hints: ['Heat.', 'Force.', 'Room to expand.'],
		followUps: ['What fills the gap?'],
		usesWhiteboard: false
	}
];

function assessor(action: string, hintLevel = 0): StoredTurn {
	return { speaker: 'assessor', action, hintLevel };
}

const candidate: StoredTurn = { speaker: 'candidate', action: null, hintLevel: null };

describe('mock interviewer', () => {
	it('starts with a warm-up and never calls a network', () => {
		const turn = mockTurn('Ada – AI Assessor', questions, replay([]), 'start');
		expect(turn.say).toContain('AI Assessor');
		expect(turn.action).toBe('continue');
		expect(interviewerTurnSchema.parse(turn)).toEqual(turn);
	});

	it('moves through a follow-up, a hint, and the next question', () => {
		const warmup = [assessor('continue')];
		const afterWarmup = mockTurn('Ada – AI Assessor', questions, replay([...warmup, candidate]), 'answer', 'Mechanics.');
		expect(afterWarmup.action).toBe('next_question');
		expect(afterWarmup.say).toContain('Sketch the flight.');

		const onFirst = [...warmup, candidate, assessor('next_question')];
		const followUp = mockTurn('Ada – AI Assessor', questions, replay([...onFirst, candidate]), 'answer', 'A V shape.');
		expect(followUp.say).toBe('Why that shape?');

		const hinted = mockTurn('Ada – AI Assessor', questions, replay(onFirst), 'hint');
		expect(hinted.action).toBe('give_hint');
		expect(hinted.hint_level_used).toBe(1);
		expect(hinted.say).toBe('Hint one.');
	});

	it('sets the safeguarding flag and stops', () => {
		const turn = mockTurn('Ada – AI Assessor', questions, replay([assessor('continue')]), 'answer', 'I want to die');
		expect(turn.safeguarding_concern).toBe(true);
		expect(turn.action).toBe('end');
		expect(turn.say).toContain('trusted adult');
	});
});
