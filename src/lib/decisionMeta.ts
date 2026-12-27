import { DecisionStatus } from './types';

// The words for a decision, used everywhere. "Discard" is a personal, reversible mark. "Delete"
// is reserved for removing a photo from the album for everyone, so the two never sound alike.
export type DecisionWords = {
	// On a button
	action: string;
	// As a group of photos
	group: string;
	// "12 photos ..."
	done: string;
};

export const DECISION_WORDS: Record<DecisionStatus, DecisionWords> = {
	[DecisionStatus.Undecided]: { action: 'Unsort', group: 'Unsorted', done: 'unsorted' },
	[DecisionStatus.Keep]: { action: 'Keep', group: 'Kept', done: 'kept' },
	[DecisionStatus.Favorite]: { action: 'Favorite', group: 'Favorites', done: 'marked as favorite' },
	[DecisionStatus.Delete]: { action: 'Discard', group: 'Discarded', done: 'discarded' }
};

export type DecisionCounts = Record<DecisionStatus, number>;

export function countDecisions(statuses: Iterable<DecisionStatus>): DecisionCounts {
	const counts: DecisionCounts = { undecided: 0, keep: 0, favorite: 0, delete: 0 };
	for (const status of statuses) counts[status]++;
	return counts;
}

export function addCounts(a: DecisionCounts, b: DecisionCounts): DecisionCounts {
	return {
		undecided: a.undecided + b.undecided,
		keep: a.keep + b.keep,
		favorite: a.favorite + b.favorite,
		delete: a.delete + b.delete
	};
}
