CREATE TABLE `rizinos_accounts` (
	`issuer` text NOT NULL,
	`subject` text NOT NULL,
	`email` text NOT NULL,
	`connected_at` integer NOT NULL,
	PRIMARY KEY(`issuer`, `subject`),
	FOREIGN KEY (`email`) REFERENCES `users`(`email`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rizinos_accounts_email_unique` ON `rizinos_accounts` (`email`);--> statement-breakpoint
CREATE TABLE `rizinos_logins` (
	`id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`nonce` text NOT NULL,
	`code_verifier` text NOT NULL,
	`redirect_to` text,
	`connect_email` text,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`connect_email`) REFERENCES `users`(`email`) ON UPDATE no action ON DELETE cascade
);
