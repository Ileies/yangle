export enum AlbumRole {
	Owner = 'owner',
	Contributor = 'contributor',
	Viewer = 'viewer'
}

export enum DecisionMode {
	Independent = 'independent',
	Together = 'together'
}

export enum ResolveMode {
	Live = 'live',
	SwipeAllThenResolve = 'swipe-all-then-resolve'
}

export enum DecisionStatus {
	Undecided = 'undecided',
	Keep = 'keep',
	Delete = 'delete',
	Favorite = 'favorite'
}

export enum Orientation {
	Portrait = 'portrait',
	Landscape = 'landscape'
}

export enum DownloadBatchStatus {
	Pending = 'pending',
	Ready = 'ready',
	Failed = 'failed'
}

export type User = {
	email: string;
	displayName: string;
	pictureId: string | null;
	createdAt: number;
};

export type Album = {
	id: number;
	ownerEmail: string;
	name: string;
	decisionMode: DecisionMode;
	resolveMode: ResolveMode | null;
	inviteToken: string | null;
	inviteRole: AlbumRole | null;
	createdAt: number;
};

export type AlbumShare = {
	id: number;
	albumId: number;
	email: string;
	role: AlbumRole;
	invitedAt: number;
};

export type PhotoUrlRef = { id: number; contentHash: string };

// An album as a card on /albums: what it looks like and how far this user got with it.
export type AlbumSummary = {
	id: number;
	name: string;
	// Null for the user's own albums.
	ownerName: string | null;
	// Only filled for the user's own albums, because it contains addresses.
	sharedWith: Omit<AlbumMember, 'role'>[];
	counts: Record<DecisionStatus, number>;
	coverPhotos: PhotoUrlRef[];
};

// Someone with access to an album. The address is only for the owner's eyes.
export type AlbumMember = {
	email: string;
	name: string;
	pictureId: string | null;
	role: AlbumRole;
};

// A photo as the album page and the viewer need it, without file paths or email addresses.
export type AlbumPhoto = {
	id: number;
	contentHash: string;
	displayName: string;
	width: number;
	height: number;
	fileSize: number;
	takenAt: number | null;
	uploadedAt: number;
	uploaderName: string;
	uploaderPictureId: string | null;
	latitude: number | null;
	longitude: number | null;
};

// Lean wire payload for the swipe deck - never the full DB row shape, kept small since an
// album's whole undecided queue ships down in one `load` call.
export type DeckPhoto = {
	id: number;
	contentHash: string;
	perceptualHash: string;
	displayName: string;
	width: number;
	height: number;
	orientation: Orientation;
	duplicateGroupId: number | null;
};

export type Photo = {
	id: number;
	albumId: number;
	contentHash: string;
	perceptualHash: string | null;
	duplicateGroupId: number | null;
	duplicateResolved: boolean;
	displayName: string;
	originalPath: string;
	compatOriginalPath: string | null;
	thumbnailPath: string;
	previewPath: string;
	width: number;
	height: number;
	orientation: Orientation;
	fileSize: number;
	takenAt: number | null;
	latitude: number | null;
	longitude: number | null;
	uploadedBy: string;
	uploadedAt: number;
};
