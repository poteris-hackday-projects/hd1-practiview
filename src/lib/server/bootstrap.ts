import type { D1Database } from '@cloudflare/workers-types';
import migrationSql from '../../../migrations/0001_initial.sql?raw';
import seedSql from '../../../scripts/seed.sql?raw';

export function sqlStatements(sql: string): string[] {
	return sql
		.split(';')
		.map((part) => part.trim())
		.filter((part) => part.split('\n').some((line) => {
			const trimmed = line.trim();
			return trimmed.length > 0 && !trimmed.startsWith('--');
		}));
}

export function makeIdempotent(sql: string): string {
	return sql
		.replaceAll('CREATE TABLE ', 'CREATE TABLE IF NOT EXISTS ')
		.replaceAll('CREATE INDEX ', 'CREATE INDEX IF NOT EXISTS ');
}

let ready: Promise<void> | undefined;

async function apply(db: D1Database) {
	const statements = [
		...sqlStatements(makeIdempotent(migrationSql)),
		...sqlStatements(seedSql)
	];
	for (const statement of statements) {
		try {
			await db.prepare(statement).run();
		} catch (error) {
			const message = error instanceof Error ? error.message : JSON.stringify(error);
			throw new Error(`Database setup failed: ${message}\n${statement.slice(0, 240)}`);
		}
	}
}

export function ensureDemoData(db: D1Database) {
	if (!ready) {
		ready = apply(db).catch((error) => {
			ready = undefined;
			throw error;
		});
	}
	return ready;
}
