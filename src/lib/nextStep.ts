// What an album page offers as its one main action.
export type NextStep =
	| { kind: 'add-photos' }
	| { kind: 'wait-for-photos' }
	| { kind: 'sort'; left: number; started: boolean }
	| { kind: 'resolve'; conflicts: number }
	| { kind: 'wait-for-others'; names: string[] }
	| { kind: 'download'; photos: number }
	| { kind: 'nothing-kept' };

export type AlbumState = {
	photoCount: number;
	unsorted: number;
	kept: number;
	canContribute: boolean;
	// Only set in albums that are decided together.
	together: { conflicts: number; stillSorting: string[] } | null;
};

export function nextStep(album: AlbumState): NextStep {
	if (album.photoCount === 0) {
		return { kind: album.canContribute ? 'add-photos' : 'wait-for-photos' };
	}
	if (album.unsorted > 0) {
		return { kind: 'sort', left: album.unsorted, started: album.unsorted < album.photoCount };
	}
	if (album.together && album.together.conflicts > 0) {
		return { kind: 'resolve', conflicts: album.together.conflicts };
	}
	if (album.together && album.together.stillSorting.length > 0) {
		return { kind: 'wait-for-others', names: album.together.stillSorting };
	}
	return album.kept > 0 ? { kind: 'download', photos: album.kept } : { kind: 'nothing-kept' };
}
