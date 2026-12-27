import { describe, expect, test } from 'bun:test';
import { nextStep, type AlbumState } from './nextStep';

const sorted: AlbumState = {
	photoCount: 10,
	unsorted: 0,
	kept: 6,
	canContribute: true,
	together: null
};

describe('nextStep', () => {
	test('an empty album asks for photos, but only from people who may add them', () => {
		const empty = { ...sorted, photoCount: 0, kept: 0 };
		expect(nextStep(empty).kind).toBe('add-photos');
		expect(nextStep({ ...empty, canContribute: false }).kind).toBe('wait-for-photos');
	});

	test('your own sorting comes before anything shared', () => {
		const step = nextStep({
			...sorted,
			unsorted: 4,
			together: { conflicts: 2, stillSorting: ['Mia'] }
		});
		expect(step).toEqual({ kind: 'sort', left: 4, started: true });
		expect(nextStep({ ...sorted, unsorted: 10 })).toMatchObject({ started: false });
	});

	test('disagreements can be settled while others are still sorting', () => {
		const together = { conflicts: 2, stillSorting: ['Mia'] };
		expect(nextStep({ ...sorted, together })).toEqual({ kind: 'resolve', conflicts: 2 });
		expect(nextStep({ ...sorted, together: { ...together, conflicts: 0 } })).toEqual({
			kind: 'wait-for-others',
			names: ['Mia']
		});
	});

	test('ends with the download, if anything was kept', () => {
		expect(nextStep(sorted)).toEqual({ kind: 'download', photos: 6 });
		expect(nextStep({ ...sorted, kept: 0 }).kind).toBe('nothing-kept');
	});
});
