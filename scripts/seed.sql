-- Idempotent local demo data. Made-up people and questions only.
-- Safe to run more than once: fixed ids, INSERT OR IGNORE.

INSERT OR IGNORE INTO profiles (id, role, display_name, created_at) VALUES
	('mentor-demo', 'mentor', 'Jordan Adeyemi', '2026-12-04T00:00:00Z'),
	('mentee-sam', 'mentee', 'Sam Okonkwo', '2026-12-04T00:00:00Z'),
	('mentee-priya', 'mentee', 'Priya Shah', '2026-12-04T00:00:00Z');

INSERT OR IGNORE INTO mentor_mentee_links (mentor_id, mentee_id, created_at) VALUES
	('mentor-demo', 'mentee-sam', '2026-12-04T00:00:00Z'),
	('mentor-demo', 'mentee-priya', '2026-12-04T00:00:00Z');

INSERT OR IGNORE INTO assessors (
	id, mentor_id, name, university, subject, interview_type, difficulty, duration_min,
	instructions, avatar_provider, avatar_id, voice_id, status, created_at
) VALUES
	(
		'assessor-cam-eng',
		'mentor-demo',
		'Ada – AI Assessor',
		'Cambridge',
		'Engineering',
		'technical',
		2,
		20,
		'Be friendly but probing. Push for reasoning, not answers. Ask the candidate to sketch before calculating.',
		'static',
		'illustrated-ada',
		'en-GB',
		'published',
		'2026-12-04T00:00:00Z'
	),
	(
		'assessor-imp-mech',
		'mentor-demo',
		'Noor – AI Assessor',
		'Imperial',
		'Mechanical Engineering',
		'technical',
		2,
		20,
		'Stay calm and curious. Ask one short question at a time. Praise clear diagrams, and never give the full answer.',
		'static',
		'illustrated-noor',
		'en-GB',
		'published',
		'2026-12-04T00:00:00Z'
	);

INSERT OR IGNORE INTO assessor_questions (
	id, assessor_id, sort_order, text, image_url, guidance, hint_1, hint_2, hint_3, follow_ups, uses_whiteboard, ai_drafted
) VALUES
	(
		'q-cam-1',
		'assessor-cam-eng',
		1,
		'A ball is thrown straight up and caught at the same height. Sketch speed against time for the whole flight, and talk through the shape.',
		NULL,
		'A strong answer draws speed falling to zero at the top and rising again, and says speed is never negative. A common slip is drawing velocity, with a sign change, while calling it speed.',
		'Speed is how fast it moves, with no direction. What is the speed at the very top?',
		'On the way up the speed falls. After the top, the speed grows again.',
		'The sketch is a V: it reaches zero at the top, then climbs back to the starting speed when caught.',
		'["Why is the slope steepness the same on both sides if air resistance is ignored?","What would the sketch look like if you plotted velocity instead?"]',
		1,
		0
	),
	(
		'q-cam-2',
		'assessor-cam-eng',
		2,
		'Road bridges often have a small gap at one end. Why is that gap there?',
		NULL,
		'A strong answer names thermal expansion: the deck grows on a hot day and needs room. A common slip is talking only about traffic vibration, or saying the gap is so rain can drain.',
		'Think about a long steel or concrete bar on a hot afternoon. What happens to its length?',
		'If the deck cannot get longer, something has to take a large force. What might that do to the supports?',
		'The gap gives the deck room to expand in the heat and shrink in the cold, so it does not push the abutments.',
		'["What would you want in that gap so a wheel does not fall in?","Does the size of the gap need to change with the length of the bridge?"]',
		0,
		0
	),
	(
		'q-cam-3',
		'assessor-cam-eng',
		3,
		'Estimate how many bicycles are being ridden in a city the size of Cambridge during a weekday morning peak. State your assumptions.',
		NULL,
		'A strong answer breaks the city into people, a share who cycle, and a share of those who are riding at that hour. The number matters less than the breakdown. A common slip is guessing one number with no steps.',
		'Start with a rough population, then the fraction who own a bicycle.',
		'Not every owner is riding at 8:30. What fraction of owners might be out in that hour?',
		'For example: 150,000 people, a third cycle, and a tenth of those are riding during the peak, which is about 5,000. Any similar breakdown is fine.',
		'["Which assumption is the weakest?","How would the estimate change on a wet day?"]',
		0,
		0
	),
	(
		'q-cam-4',
		'assessor-cam-eng',
		4,
		'Two resistors, 2 ohm and 4 ohm, are in series with a 12 volt battery. Find the current, and sketch the circuit.',
		NULL,
		'A strong answer adds the resistances, then uses current = voltage / resistance. A common slip is using the product of the resistances, or treating them as parallel.',
		'In series, the same current passes through both resistors. What is the total resistance?',
		'Total resistance is 2 + 4. You have 12 volts across that total.',
		'Total resistance is 6 ohm, so the current is 12 / 6 = 2 amps.',
		'["What is the voltage across the 4 ohm resistor alone?","How would the current change if the resistors were in parallel?"]',
		1,
		0
	),
	(
		'q-imp-1',
		'assessor-imp-mech',
		1,
		'A block sits on a rough slope and does not slide. Draw the forces on the block, and say how they balance.',
		NULL,
		'A strong answer shows weight, normal force at right angles to the slope, and friction up the slope. A common slip is drawing the normal vertically, or forgetting friction.',
		'Weight acts straight down. The slope pushes back at right angles to its surface. What is that push called?',
		'Because the block is still, something along the slope cancels the downhill part of the weight. Which force is that?',
		'Weight down, normal out of the slope, friction up the slope. Along the slope, friction equals the downhill component of weight.',
		'["What changes in the drawing if the block is on the point of sliding?","Where would you draw the friction arrow if the block were being pushed up the slope at constant speed?"]',
		1,
		0
	),
	(
		'q-imp-2',
		'assessor-imp-mech',
		2,
		'In your own words, what is the difference between stress and strain?',
		NULL,
		'A strong answer says stress is force per area inside the material, and strain is the change in length divided by the original length. A common slip is using the two words for the same idea.',
		'One of them is about force. The other is about how much the shape changes.',
		'Stress uses newtons and square metres. Strain is a ratio of two lengths, so it has no units.',
		'Stress is force divided by area. Strain is extension divided by original length.',
		'["If you double the cross-section and keep the force the same, which one changes?","Why can two materials have the same stress and different strain?"]',
		0,
		0
	),
	(
		'q-imp-3',
		'assessor-imp-mech',
		3,
		'A simple gear pair doubles the speed of the output shaft. What happens to the torque, if we ignore friction? Explain with a sketch if you like.',
		NULL,
		'A strong answer says power is roughly unchanged, so doubling speed halves torque. A common slip is saying torque doubles as well.',
		'Think about power as torque times rotational speed. If friction is ignored, what happens to the power through the pair?',
		'Speed doubled and power stayed about the same. What does that force the torque to do?',
		'Output torque is about half the input torque, because power is torque times speed and the speed doubled.',
		'["Which gear is the smaller one?","What changes if friction is not ignored?"]',
		1,
		0
	),
	(
		'q-imp-4',
		'assessor-imp-mech',
		4,
		'Sketch a simple wall bracket that holds one end of a bookshelf. Mark where you expect it to be strongest, and why.',
		NULL,
		'A strong answer shows a shelf support with a diagonal brace or a thicker section near the wall, and says the joint at the wall sees the largest moment. A common slip is adding decoration with no load path.',
		'The shelf load tries to rotate the bracket off the wall. Where is that turning effect largest?',
		'A triangle with a diagonal brace keeps its shape. Where would you put that brace?',
		'Put material and a brace near the wall joint, because that is where the bending moment is largest. The outer tip carries less moment.',
		'["How would the sketch change for a heavier shelf?","What might fail first if the brace were left out?"]',
		1,
		0
	);

INSERT OR IGNORE INTO assessor_shares (id, assessor_id, scope, mentee_id, link_token) VALUES
	('share-cam-all', 'assessor-cam-eng', 'all_mentees', NULL, NULL),
	('share-imp-all', 'assessor-imp-mech', 'all_mentees', NULL, NULL);
