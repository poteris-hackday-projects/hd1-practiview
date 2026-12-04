import { describe, expect, it } from 'vitest';
import { makeIdempotent, sqlStatements } from './bootstrap';

describe('demo bootstrap SQL', () => {
	it('creates tables only when they are missing', () => {
		const sql = makeIdempotent('CREATE TABLE profiles (id TEXT);\nCREATE INDEX profiles_id ON profiles (id);');
		expect(sql).toContain('CREATE TABLE IF NOT EXISTS profiles');
		expect(sql).toContain('CREATE INDEX IF NOT EXISTS profiles_id');
	});

	it('keeps real statements and drops comment-only chunks', () => {
		const statements = sqlStatements('-- note\nCREATE TABLE a (id TEXT);\n-- only\n;\nINSERT INTO a VALUES (1);');
		expect(statements).toHaveLength(2);
	});
});
