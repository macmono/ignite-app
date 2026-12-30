import { Icon } from "@/components/icon";
import { ago } from "@/lib/dates";
import { setPrayerStatus, togglePraying } from "./actions";
import { PendingButton } from "./pending-button";
import type { PrayerCard } from "./prayer-data";
import { audienceLabel, prayingLine } from "./prayer-rules";

/** One request on the prayer wall. Rendered behind <Suspense> (it reads the clock for "Today"). */
export function PrayerCardView({ card }: { card: PrayerCard }) {
  const { praying } = card;
  return (
    <article className="card">
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <span className="avatar" aria-hidden="true">{card.authorName.charAt(0)}</span>
        <div>
          <b>{card.authorName}{card.mine && " (you)"}</b>
          <p className="m">{card.groupName} · {audienceLabel(card.audience, card.status)} · {ago(card.createdAt)}</p>
        </div>
      </div>
      <p style={{ whiteSpace: "pre-wrap" }}>{card.body}</p>
      {card.status === "answered" && (
        <p className="success row"><Icon name="check" /> Answered</p>
      )}
      {card.status === "waiting" && (
        <p className="m row"><Icon name="clock" /> A leader will check this before all of Ignite sees it.</p>
      )}
      {card.replies.map((r) => (
        <div key={r.id} className="reply"><p><b>{r.who}:</b> {r.body}{r.edited && <span className="m"> (edited)</span>}</p></div>
      ))}
      {card.mine ? (
        <>
          {card.status === "active" && (
            <form action={setPrayerStatus} className="row">
              <input type="hidden" name="id" value={card.id} />
              <PendingButton className="btn-secondary" name="to" value="answered"><Icon name="check" /> Answered</PendingButton>
              <PendingButton className="btn-link" name="to" value="archived">Archive</PendingButton>
            </form>
          )}
          {card.status !== "waiting" && (
            <p className="m">{prayingLine(praying.names, praying.me, praying.others, true)}</p>
          )}
        </>
      ) : (
        <>
          <form action={togglePraying}>
            <input type="hidden" name="id" value={card.id} />
            <PendingButton className="chip-btn" aria-pressed={praying.me}>
              <Icon name="heart" /> Praying
            </PendingButton>
          </form>
          <p className="m">{prayingLine(praying.names, praying.me, praying.others)}</p>
        </>
      )}
    </article>
  );
}
