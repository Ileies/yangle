import cafe from './cafe-dark.webp';
import cafeSmall from './cafe-dark-small.webp';
import canal from './canal.webp';
import canalSmall from './canal-small.webp';
import cow from './cow-shaky.webp';
import cowSmall from './cow-shaky-small.webp';
import dogShaky from './dog-shaky.webp';
import dog from './dog.webp';
import dogSmall from './dog-small.webp';
import harbour from './harbour.webp';
import harbourSmall from './harbour-small.webp';
import lake from './lake.webp';
import lakeSmall from './lake-small.webp';
import village from './village.webp';
import villageSmall from './village-small.webp';

export type DemoPhoto = {
	id: number;
	displayName: string;
	src: string;
	small: string;
	width: number;
	height: number;
};

const portrait = { width: 800, height: 1000 };

// The album to try on the info page. Like every real one, it has a few that went wrong.
export const DEMO_PHOTOS: DemoPhoto[] = [
	{
		id: 1,
		displayName: 'Boats on a canal between old houses',
		src: canal,
		small: canalSmall,
		...portrait
	},
	{ id: 2, displayName: 'A shaky photo of a cow', src: cow, small: cowSmall, ...portrait },
	{
		id: 3,
		displayName: 'White houses and a windmill on a hill',
		src: village,
		small: villageSmall,
		...portrait
	},
	{
		id: 4,
		displayName: 'A black puppy looking up',
		src: dog,
		small: dogSmall,
		...portrait
	},
	{
		id: 5,
		displayName: 'A crooked photo of a café table, far too dark',
		src: cafe,
		small: cafeSmall,
		...portrait
	},
	{
		id: 6,
		displayName: 'A lake with mountains in the evening',
		src: lake,
		small: lakeSmall,
		width: 1200,
		height: 800
	},
	{
		id: 7,
		displayName: 'A wooden sailing boat in the harbour',
		src: harbour,
		small: harbourSmall,
		...portrait
	}
];

export const DEMO_BURST = {
	sharp: { src: dog, alt: 'A black puppy looking up, in focus' },
	shaky: { src: dogShaky, alt: 'The same puppy, blurred' },
	ratio: portrait.width / portrait.height
};

export const DEMO_DISPUTED = { src: harbour, alt: 'A wooden sailing boat in the harbour' };

export const DEMO_CREDITS =
	'Linh Nguyen, Elias Carlsson, Margaret Barley, André Spieker, Luke Chesser, Matteo Minelli and Martin Wessely';
