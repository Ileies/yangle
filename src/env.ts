import { defineEnvVars } from '@sveltejs/kit/env';

const optionalString = (input: string | undefined) => input ?? '';

export const variables = defineEnvVars({
	DATA_DIR: { schema: optionalString },
	// The person responsible for the site, shown on /imprint and /privacy. Personal data, so it
	// stays out of the repository. Both pages fail with a 500 while one of the two is missing.
	LEGAL_EMAIL: { schema: optionalString },
	LEGAL_NAME: { schema: optionalString },
	ORIGIN: { schema: optionalString },
	// Login with RizinOS. Without id and secret the login is not offered.
	RIZINOS_CLIENT_ID: { schema: optionalString },
	RIZINOS_CLIENT_SECRET: { schema: optionalString },
	RIZINOS_ISSUER: { schema: (input) => input || 'https://api.rizinos.com' },
	SMTP_FROM: { schema: optionalString },
	SMTP_HOST: { schema: optionalString },
	SMTP_PASS: { schema: optionalString },
	SMTP_PORT: { schema: optionalString },
	SMTP_USER: { schema: optionalString }
});
