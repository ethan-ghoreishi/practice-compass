/**
 * The one quiet session line: clock time spent in this session and what is
 * still ahead. Whole minutes — spent rounds down like a clock, what is left
 * rounds up so a few seconds still read as "1 min left". Never a live region:
 * a figure that changes every minute must not interrupt a screen reader.
 */
export function SessionTime({
  spentSeconds,
  remainingSeconds,
  partial = false,
  ended = false,
}: {
  spentSeconds: number;
  remainingSeconds: number;
  /** An older run without measured time for every row: spent is a lower bound. */
  partial?: boolean;
  /** A routine whose timeline is over: nothing more is practised until Finish. */
  ended?: boolean;
}) {
  const spent = Math.floor(spentSeconds / 60);
  const left = Math.ceil(remainingSeconds / 60);
  return (
    <p className="tiny faint session-time" style={{ margin: 0 }}>
      <span dir="ltr">
        {partial ? 'at least ' : ''}
        {spent} min spent · {ended ? 'timeline complete' : `${left} min left`}
      </span>
    </p>
  );
}
