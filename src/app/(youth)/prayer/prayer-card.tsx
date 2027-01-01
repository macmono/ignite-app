import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { ago } from "@/lib/dates";
import { deleteMyReply, setPrayerStatus, togglePraying } from "./actions";
import { LeaderReplyForm } from "./leader-reply-form";
import { NoteBody } from "./note-body";
import { PendingButton } from "./pending-button";
import type { PrayerCard } from "./prayer-data";
import { Patrick_Hand } from "next/font/google";
import type { CSSProperties } from "react";
import { audienceLabel, noteLook, prayingLine } from "./prayer-rules";
import styles from "./wall.module.css";

// Handwriting only for the name line: it's hard to read in longer text.
const hand = Patrick_Hand({ subsets: ["latin"], weight: "400" });

/** The wall: two columns of small notes (user testing: see more requests at once). */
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
        <Avatar name={card.authorName} avatar={card.authorAvatar} size={32} />
        <div className={styles.whoText}>
          <p className={`${hand.className} ${styles.name}`}>{card.authorName}{card.mine && " (you)"}</p>
          {/* Short group name ("Senior girls", not "Senior girls (Years 11–12)"): the notes are narrow. */}
          <p className={styles.meta}>{card.groupName.replace(/\s*\(.*\)\s*$/, "")} · {ago(card.createdAt)}</p>
        </div>
      </div>
      {(card.status === "waiting" || card.audience !== "group") && (
        <p className={styles.tag}>
          {card.status === "waiting" && <Icon name="clock" size={14} />} {audienceLabel(card.audience, card.status)}
        </p>
      )}
      <NoteBody text={card.body} />
      {card.status === "answered" && (
        <p className={`success row ${styles.small}`}><Icon name="check" size={16} /> Answered</p>
      )}
      {card.replies.length > 0 && (
        <details className={styles.replies}>
          <summary>{card.replies.length === 1 ? "1 leader reply" : `${card.replies.length} leader replies`}</summary>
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
        </details>
      )}
      {card.canReply && <LeaderReplyForm prayerId={card.id} />}
      {card.mine ? (
        <>
          {card.status === "active" && (
            <form action={setPrayerStatus} className={`row ${styles.actions}`}>
              <input type="hidden" name="id" value={card.id} />
              <PendingButton className="btn-link" name="to" value="answered"><Icon name="check" size={16} /> Answered</PendingButton>
              <PendingButton className="btn-link" name="to" value="archived">Archive</PendingButton>
            </form>
          )}
          {/* Tapped Answered by mistake? It can be undone here, not only from My history. */}
          {card.status === "answered" && (
            <form action={setPrayerStatus} className={`row ${styles.actions}`}>
              <input type="hidden" name="id" value={card.id} />
              <PendingButton className="btn-link" name="to" value="active">Undo</PendingButton>
              <PendingButton className="btn-link" name="to" value="archived">Archive</PendingButton>
            </form>
          )}
          {card.status !== "waiting" && <PrayingNames line={prayingLine(praying.names, praying.me, praying.others)} />}
        </>
      ) : (
        <>
          <form action={togglePraying}>
            <input type="hidden" name="id" value={card.id} />
            <PendingButton className="chip-btn" aria-pressed={praying.me}>
              <Icon name="heart" size={18} /> Praying
            </PendingButton>
          </form>
          <PrayingNames line={prayingLine(praying.names, praying.me, praying.others)} />
        </>
      )}
    </article>
  );
}

function PrayingNames({ line }: { line: string }) {
  return line ? <p className={styles.meta}>{line}</p> : null;
}
