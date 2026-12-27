import { describe, expect, test } from 'bun:test';
import { DecisionWriter, type DecisionWrite, type SaveState } from './decisionWriter';
import { DecisionStatus } from './types';

const { Keep, Delete, Undecided } = DecisionStatus;

function recorder(failures = 0) {
	const batches: DecisionWrite[][] = [];
	const states: SaveState[] = [];
	const writer = new DecisionWriter({
		batchIntervalMs: 1,
		retryDelaysMs: [1, 1],
		onStateChange: (state) => states.push(state),
		send: async (batch) => {
			batches.push(batch);
			if (failures-- > 0) throw new Error('offline');
		}
	});
	return { writer, batches, states };
}

describe('DecisionWriter', () => {
	test('sends only the newest status of a photo', async () => {
		const { writer, batches } = recorder();
		writer.write(1, Keep);
		writer.write(2, Keep);
		writer.write(1, Undecided);
		await writer.whenSettled();
		expect(batches).toEqual([
			[
				{ photoId: 2, status: Keep },
				{ photoId: 1, status: Undecided }
			]
		]);
	});

	test('a retried batch never overwrites a later decision', async () => {
		const { writer, batches, states } = recorder(1);
		writer.write(1, Delete);
		writer.flush();
		writer.write(1, Undecided);
		await writer.whenSettled();
		expect(batches.at(-1)).toEqual([{ photoId: 1, status: Undecided }]);
		expect(states).toEqual(['retrying', 'saved']);
	});

	test('gives up after the last attempt and can be started again', async () => {
		const { writer, batches, states } = recorder(3);
		writer.write(1, Keep);
		await writer.whenSettled();
		expect(states.at(-1)).toBe('failed');
		expect(writer.busy).toBe(false);

		writer.retry();
		await writer.whenSettled();
		expect(states.at(-1)).toBe('saved');
		expect(batches).toHaveLength(4);
	});

	test('nothing to save settles at once', async () => {
		const { writer, batches } = recorder();
		await writer.whenSettled();
		expect(batches).toHaveLength(0);
	});
});
