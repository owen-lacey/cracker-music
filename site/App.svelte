<script lang="ts">
	import CarolPicker from "./components/CarolPicker.svelte";
	import CarolsRace from "./components/CarolsRace.svelte";
	import CarolsTally from "./components/CarolsTally.svelte";
	import CarolTally from "./components/CarolTally.svelte";
	import CarolTrack from "./components/CarolTrack.svelte";
	import FairSplit from "./components/FairSplit.svelte";
	import InstrumentPicker from "./components/InstrumentPicker.svelte";
	import NoteNumber from "./components/NoteNumber.svelte";
</script>

<main>
	<header>
		<h1>
			A Quantitative Analysis of Workload Distribution in Christmas Cracker
			Orchestras
		</h1>
		<p>Owen Lacey</p>
		<p><time datetime="2026-12">December 2026</time></p>
	</header>

	<p>
		My favourite Christmas crackers are the ones with little musical instruments
		in. Along with the tissue paper party hat and horrendous joke, you get a
		little bell, a whistle or, in the worst case, a xylophone in each cracker.
	</p>
	<p>
		This usually works best in a pack where each instrument is numbered one to
		eight:
	</p>
	<InstrumentPicker />

	<p>
		These notes make up the major scale. Play them in order and it should sound
		familiar. As well as the instruments, you get some sheet music in the form
		of a string of numbers between <NoteNumber number={1} /> and <NoteNumber
			number={8}
		/>.
	</p>

	<p>
		Now, I'm a massive music nerd. If I get <NoteNumber number={5} />, I'm
		buzzing. Conversely, completely dejected if I get <NoteNumber number={7} /> -
		christmas ruined. These emotions are vibes-based and completely unscientific.
	</p>
	<p>
		Now imagine you've pulled a cracker and got one of these numbers. Here's how
		much you'd be involved in a rendition of Jingle Bells. Press 'play' to hear
		it:
	</p>

	<CarolTrack slug="jingle-bells" />
	<p>
		I'm going to show you what the best (or worst, depending on your musical
		talents) number to get is, and how you can split the instruments fairly with
		your loved ones.
	</p>

	<p>
		Back to Jingle Bells. Let's play it again and keep track of how often each
		number is played.
	</p>
	<CarolTally slug="jingle-bells" />

	<p>
		Whoever had bell <NoteNumber number={3} /> is working overtime with 24 notes,
		whilst <NoteNumber number={6} />, <NoteNumber number={7} /> and <NoteNumber
			number={8}
		/> have nothing to do. This carol is pleasing because it fits into the provided
		8 notes. Let's do the same tallying exercise for Rudolph now:
	</p>

	<CarolTally slug="rudolph-the-red-nosed-reindeer" />

	<p>
		It was going so well until the second-to-last note. You need a <NoteNumber
			number={2}
		/>, but an octave lower. If you'd had 9 whistles, it would have been fine,
		but I guess that's not a good enough excuse for the manufacturers to add
		another.
	</p>

	<p>
		Joy to the World is far more pleasing and manages to get everyone round the
		table involved as early as it's possible to do so:
	</p>

	<CarolTally slug="joy-to-the-world" />
	<p>
		Only 4 of our 20 carols can fit all notes on these 8 pitches without going
		up or down an octave, making them 100% playable. The rest need to make
		compromises here and there, and hope the listener can still make out the
		tune when the octaves are jumping all over the place. Select a carol below
		and listen for yourself:
	</p>
	<CarolPicker />

	<p>
		We saw how diplomatic Joy to the World was, giving everyone around the table
		a turn, but who gets the most turns in total across the whole repertoire?
		Let's play all 20 carols back to back and keep track of the cumulative
		score.
	</p>
	<CarolsRace />

	<p>
		I wanted <NoteNumber number={5} />, but it's <NoteNumber number={3} /> who takes
		the win after a dominant performance in Jingle Bells. On the other hand, I owe
		<NoteNumber number={7} /> an apology.
	</p>
	<p>
		I'll accept a small caveat in that <NoteNumber number={1} /> and <NoteNumber
			number={8}
		/> are technically the same note, just an octave apart, but we're measuring the
		number of times that specific bell is rung, so there is a difference for our purposes.
	</p>
	<p>
		Below are the final results. Select a carol to see its contribution to the
		scores.
	</p>
	<CarolsTally />

	<p>
		That's all well and good, but we're not necessarily going to have 8 people
		round the table. Below is a grid that divvies out the instruments based on
		how many people there are, optimising for everyone having as equal a share
		as possible.
	</p>
	<FairSplit />

	<p>
		There we are. I accept full credit for keeping your Christmas argument-free.
		Now, who fancies a game of Monopoly?
	</p>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 2rem 1rem;
	}

	/* Title, author and date, centred like LaTeX's \maketitle. */
	header {
		text-align: center;
		margin-bottom: 2.5rem;
	}

	/* The card's title weight. */
	h1 {
		font-weight: 500;
	}

	header p {
		margin: 0.5rem 0;
		font-size: 1.125rem;
	}

	blockquote {
		color: var(--editorial-color);
		border-inline-start: 0.2rem solid currentColor;
		margin: 1rem 0;
		padding-inline-start: 1rem;
	}
</style>
