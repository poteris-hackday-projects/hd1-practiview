declare global {
	namespace App {
		interface Platform {
			env: {
				DB: import('@cloudflare/workers-types').D1Database;
				BUCKET: import('@cloudflare/workers-types').R2Bucket;
			};
		}
	}
}

export {};
