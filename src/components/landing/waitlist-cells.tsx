// Waitlist fill grid under the hero email input: 100 cells for the 100 spots
// the consent line promises, two rows of 50, filling column by column from
// the left like a charge meter. One lit cell is one signup. Mounted only on
// the hero form — the final CTA keeps just the words.
//
// The #91 honesty rule applies: with no measurement behind it (fetch failed,
// db unreachable) every cell stays unlit, because a lit cell is a person and
// the grid must not invent one.
import { useWaitlistCount } from "#/components/landing/use-waitlist-count";
import "#/components/landing/waitlist-cells.css";

const CAPACITY = 100;

export function WaitlistCells() {
	const count = useWaitlistCount();
	const lit = count === null ? 0 : Math.min(Math.max(count, 0), CAPACITY);
	// One string serves the hover tooltip and the screen reader, so the two
	// never drift apart.
	const reading =
		count === null ? "No reading" : `${lit} of ${CAPACITY} spots claimed`;
	return (
		<div className="lp-cells" role="img" title={reading} aria-label={reading}>
			{Array.from({ length: CAPACITY }, (_, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: the cells are a fixed positional grid
					key={i}
					className={i < lit ? "lp-cell lp-cell-lit" : "lp-cell"}
				/>
			))}
		</div>
	);
}
