import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { ago } from "@/lib/dates";
import { deleteMyReply, setPrayerStatus, togglePraying } from "./actions";
import { LeaderReplyForm } from "./leader-reply-form";
import { PendingButton } from "./pending-button";
import type { PrayerCard } from "./prayer-data";
import { Patrick_Hand } from "next/font/google";
import type { CSSProperties } from "react";
import { audienceLabel, noteLook, prayingLine } from "./prayer-rules";
import styles from "./wall.module.css";

// Handwriting only for the name line: it's hard to read in longer text.
const hand = Patrick_Hand({ subsets: ["latin"], weight: "400" });

/** The wall: one column on phones, two on wider screens. */
export function PrayerWall({ children }: { children: React.ReactNode }) {
  return <div className={styles.wall}>{children}</div>;
}

/** One request on the prayer wall, as a sticky note. Rendered behind <Suspense> (it reads the clock for "Today"). */
export function PrayerCardView({ card }: { card: PrayerCard }) {
  const { praying } = card;
  const look = noteLook(card.id);
  return (
    <article className={`col ${styles.note} ${styles[look.tint]}`} style={{ "--tilt": `${look.tilt}deg` } as CSSProperties}>
      <div className={styles.who}>
        <Avatar name={card.authorName} avatar={card.authorAvatar} size={44} />
        <div>
          <p className={`${hand.className} ${styles.name}`}>{card.authorName}{card.mine && " (you)"}</p>
          <p className={styles.meta}>{card.groupName} · {audienceLabel(card.audience, card.status)} · {ago(card.createdAt)}</p>
        </div>
      </div>
      <p className={styles.body}>{card.body}</p>
      {card.status === "answered" && (
        <p className="success row"><Icon name="check" /> Answered</p>
      )}
      {card.status === "waiting" && (
        <p className="m row"><Icon name="clock" /> A leader will check this before all of Ignite sees it.</p>
      )}
      {card.replies.map((r) => (
        <div key={r.id} className="reply from-leader col" style={{ gap: 4 }}>
          <p><b>{r.who}:</b> {r.body}{r.edited && <span className="m"> (edited)</span>}</p>
          {r.mine && (
            <form action={deleteMyReply}>
              <input type="hidden" name="id" value={r.id} />
              <PendingButton className="btn-link">Delete my reply</PendingButton>
            </form>
          )}
        </div>
      ))}
      {card.canReply && <LeaderReplyForm prayerId={card.id} />}
      {card.mine ? (
        <>
          {card.status === "active" && (
            <form action={setPrayerStatus} className="row">
              <input type="hidden" name="id" value={card.id} />
              <PendingButton className="btn-secondary" name="to" value="answered"><Icon name="check" /> Answered</PendingButton>
              <PendingButton className="btn-link" name="to" value="archived">Archive</PendingButton>
            </form>
          )}
          {/* Tapped Answered by mistake? It can be undone here, not only from My history. */}
          {card.status === "answered" && (
            <form action={setPrayerStatus} className="row">
              <input type="hidden" name="id" value={card.id} />
              <PendingButton className="btn-link" name="to" value="active">Undo Answered</PendingButton>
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
