import { heicSupported } from '#lib/server/storage.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ heicSupported });
