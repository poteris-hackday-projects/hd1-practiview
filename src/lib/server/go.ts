import { Redirect } from '@sveltejs/kit/internal';

export function go(location: string): never {
	throw new Redirect(303, location);
}
