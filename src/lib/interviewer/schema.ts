import { z } from 'zod';

export const interviewerTurnSchema = z.object({
	say: z.string().min(1),
	action: z.enum(['continue', 'give_hint', 'next_question', 'end']),
	hint_level_used: z.number().int().min(0).max(3),
	safeguarding_concern: z.boolean()
});

export type InterviewerTurn = z.infer<typeof interviewerTurnSchema>;
