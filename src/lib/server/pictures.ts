// Profile pictures. Each one is a file named after a random id, which is also its address. A new
// picture gets a new id, so browsers can keep the old address for good without showing an old face.
import { eq } from 'drizzle-orm';
import { unlink } from 'node:fs/promises';
import { IMAGE_QUALITY, PICTURE_PX } from '#lib/constants.js';
import { shareAnAlbum } from '#lib/server/albums.js';
import { storagePath, writeAtomic } from '#lib/server/storage.js';
import { randomToken } from '#lib/utils.js';
import { db } from './db';
import { users } from './db/schema';

const pathOf = (pictureId: string) => storagePath('pictures', `${pictureId}.webp`);

// Takes the square the browser has cut out. It is always encoded again, so whatever was sent, only
// an image of our own making is ever served. Returns false if it is not a square image.
export async function savePicture(email: string, upload: Buffer): Promise<boolean> {
	let webp: Buffer;
	try {
		const { width, height } = await new Bun.Image(upload).metadata();
		if (width !== height) return false;
		webp = await new Bun.Image(upload)
			.resize(PICTURE_PX, PICTURE_PX)
			.webp({ quality: IMAGE_QUALITY })
			.buffer();
	} catch {
		return false;
	}

	const pictureId = randomToken(16);
	await writeAtomic(pathOf(pictureId), (tempPath) => Bun.write(tempPath, webp));
	await replacePicture(email, pictureId);
	return true;
}

export async function removePicture(email: string): Promise<void> {
	await replacePicture(email, null);
}

async function replacePicture(email: string, pictureId: string | null): Promise<void> {
	// Nothing awaited in between, so that two changes at once cannot leave a file behind.
	const user = db
		.select({ pictureId: users.pictureId })
		.from(users)
		.where(eq(users.email, email))
		.get();
	db.update(users).set({ pictureId }).where(eq(users.email, email)).run();
	if (user?.pictureId) await unlink(pathOf(user.pictureId)).catch(() => {});
}

export type PictureAccess = { status: 200; path: string } | { status: 403 | 404 };

// People see the pictures of those they share an album with, and their own.
export async function openPicture(pictureId: string, viewerEmail: string): Promise<PictureAccess> {
	// Only ids from the database become a path.
	const owner = await db.query.users.findFirst({ where: eq(users.pictureId, pictureId) });
	if (!owner) return { status: 404 };
	const allowed = owner.email === viewerEmail || (await shareAnAlbum(owner.email, viewerEmail));
	return allowed ? { status: 200, path: pathOf(pictureId) } : { status: 403 };
}
