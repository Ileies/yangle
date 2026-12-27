import { DecisionStatus } from '#lib/types.js';
import bench from './bench.webp';
import benchSmall from './bench-small.webp';
import dogCut from './dog-cut-small.webp';
import dogDark from './dog-dark-small.webp';
import dogShaky from './dog-shaky.webp';
import dogShakySmall from './dog-shaky-small.webp';
import dogTilt from './dog-tilt-small.webp';
import dog from './dog.webp';
import dogSmall from './dog-small.webp';
import hut from './hut.webp';
import hutSmall from './hut-small.webp';
import lights from './lights.webp';
import lightsSmall from './lights-small.webp';
import pelicans from './pelicans.webp';
import pelicansSmall from './pelicans-small.webp';
import pocket from './pocket.webp';
import pocketSmall from './pocket-small.webp';
import shoes from './shoes.webp';
import shoesSmall from './shoes-small.webp';
import sparkler from './sparkler.webp';
import sparklerSmall from './sparkler-small.webp';
import surf from './surf.webp';
import surfSmall from './surf-small.webp';
import van from './van.webp';
import vanSmall from './van-small.webp';
import wheel from './wheel-shaky.webp';
import wheelSmall from './wheel-shaky-small.webp';

export type DemoPhoto = {
	id: number;
	displayName: string;
	src: string;
	small: string;
	width: number;
	height: number;
};

const landscape = { width: 1200, height: 800 };
const portrait = { width: 900, height: 1200 };
const square = { width: 1000, height: 1000 };

// The album to try on the info page: one road trip. Like every real one, it has a few photos that
// went wrong.
export const DEMO_PHOTOS: DemoPhoto[] = [
	{
		id: 1,
		displayName: 'A lifeguard hut on an empty beach',
		src: hut,
		small: hutSmall,
		...square
	},
	{
		id: 2,
		displayName: 'A shaky photo of a Ferris wheel',
		src: wheel,
		small: wheelSmall,
		...landscape
	},
	{
		id: 3,
		displayName: 'Two shoes on a meadow, taken lying down',
		src: shoes,
		small: shoesSmall,
		...landscape
	},
	{
		id: 4,
		displayName: 'A surfboard on the beach at sunset',
		src: surf,
		small: surfSmall,
		...landscape
	},
	{
		id: 5,
		displayName: 'The inside of a car, crooked and far too dark',
		src: pocket,
		small: pocketSmall,
		...portrait
	},
	{
		id: 6,
		displayName: 'An alley under strings of lights at night',
		src: lights,
		small: lightsSmall,
		...portrait
	},
	{
		id: 7,
		displayName: 'A pelican on a wooden pier',
		src: pelicans,
		small: pelicansSmall,
		...landscape
	},
	{
		id: 8,
		displayName: 'Hands holding a sparkler',
		src: sparkler,
		small: sparklerSmall,
		...portrait
	},
	{
		id: 9,
		displayName: 'Two people on a bench, looking at the sea',
		src: bench,
		small: benchSmall,
		...landscape
	},
	{ id: 10, displayName: 'An old blue camper van', src: van, small: vanSmall, ...landscape }
];

// The info page opens in the middle of sorting, so that it is clear at once where photos go.
export const DEMO_SORTED: [number, DecisionStatus][] = [
	[1, DecisionStatus.Keep],
	[2, DecisionStatus.Delete],
	[3, DecisionStatus.Keep]
];

export const DEMO_BURST = {
	sharp: { src: dog, alt: 'A black puppy looking up, in focus' },
	shaky: { src: dogShaky, alt: 'The same puppy, blurred' },
	ratio: 4 / 5,
	series: [
		{ src: dogTilt, status: DecisionStatus.Delete },
		{ src: dogShakySmall, status: DecisionStatus.Delete },
		{ src: dogSmall, status: DecisionStatus.Keep },
		{ src: dogDark, status: DecisionStatus.Delete },
		{ src: dogCut, status: DecisionStatus.Delete }
	]
};

const { Keep, Delete, Favorite } = DecisionStatus;

// Three people, the same five photos. Only the fourth one is worth a conversation.
export const DEMO_TOGETHER = {
	photos: [vanSmall, wheelSmall, surfSmall, shoesSmall, pelicansSmall],
	people: [
		{ name: 'You', decisions: [Keep, Delete, Keep, Delete, Keep] },
		{ name: 'Mia', decisions: [Favorite, Delete, Keep, Favorite, Keep] },
		{ name: 'Jonas', decisions: [Keep, Delete, Keep, Delete, Keep] }
	],
	disputed: 3
};

export const DEMO_CREDITS =
	'Gabriel Santiago, Ilya, Ilham Rahmansyah, Joschko Hammermann, Josh Felise, Matthew Skinner, Yair Hazout, Morgan Sessions, Charlie Foster, Kyle Szegedi and André Spieker';
