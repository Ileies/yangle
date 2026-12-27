import { SWIPE_DISMISS_PX, SWIPE_DISMISS_VELOCITY, SWIPE_FLICK_MIN_PX } from './constants';
import { DecisionStatus } from './types';

// 'up' is the only vertical direction that means anything, pulling down just resists.
export type SwipeAxis = 'horizontal' | 'up';

const LOCK_PX = 10;

export function lockAxis(mx: number, my: number, allowUp: boolean): SwipeAxis | null {
	if (Math.hypot(mx, my) < LOCK_PX) return null;
	if (Math.abs(mx) >= Math.abs(my)) return 'horizontal';
	return allowUp && my < 0 ? 'up' : null;
}

export function decisionTowards(axis: SwipeAxis | null, mx: number): DecisionStatus | null {
	if (axis === 'up') return DecisionStatus.Favorite;
	if (axis === 'horizontal' && mx !== 0) {
		return mx > 0 ? DecisionStatus.Keep : DecisionStatus.Delete;
	}
	return null;
}

export type Release = {
	axis: SwipeAxis | null;
	movement: [number, number];
	// Speed per axis, without a sign, in px/ms.
	velocity: [number, number];
	// Which way the finger was moving when it let go: -1, 0 or 1 per axis.
	direction: [number, number];
};

// What letting go right now does. A flick only counts if it continues the drag, so throwing the
// card back towards the middle is a way to change your mind and never a decision.
export function decisionOnRelease(release: Release): DecisionStatus | null {
	const { axis } = release;
	if (!axis) return null;
	const index = axis === 'horizontal' ? 0 : 1;
	const travelled = release.movement[index];
	if (axis === 'up' && travelled >= 0) return null;

	const far = Math.abs(travelled) > SWIPE_DISMISS_PX;
	const flicked =
		Math.abs(travelled) > SWIPE_FLICK_MIN_PX &&
		release.velocity[index] > SWIPE_DISMISS_VELOCITY &&
		Math.sign(release.direction[index]) === Math.sign(travelled);
	const pulledBack =
		release.velocity[index] > SWIPE_DISMISS_VELOCITY &&
		Math.sign(release.direction[index]) === -Math.sign(travelled);

	if (pulledBack || (!far && !flicked)) return null;
	return decisionTowards(axis, release.movement[0]);
}
