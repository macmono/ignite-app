import "server-only";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { LEVEL_LINES, LEVEL_WORDS, fireLabel, loadCampfire } from "@/lib/campfire";
import { supabaseServer } from "@/lib/supabase/server";
import { Fire } from "./fire";
import styles from "./campfire.module.css";

/**
 * "Your group’s fire" for the youth Today page, linking to /campfire.
 * Reads the session: render it inside <Suspense>, after requireYouth().
 */
export async function CampfireCard() {
  const { groups } = await loadCampfire(await supabaseServer());
  const mine = groups.find((g) => g.isMine);

  return (
    <section className={`card soft ${styles.card}`} aria-labelledby="my-group-fire">
      {mine ? (
        <Fire level={mine.level} label={fireLabel("Your group’s fire", mine.level)} />
      ) : (
        <Fire level={0} label="Your group’s fire will show here soon" />
      )}
      <div className={styles.cardText}>
        <h2 id="my-group-fire" className={styles.cardTitle}>Your group’s fire</h2>
        {mine ? (
          <>
            <p className={styles.words}>{LEVEL_WORDS[mine.level]}</p>
            <p className="m">{LEVEL_LINES[mine.level]}</p>
          </>
        ) : (
          <p className="m">Your group’s fire will show here soon. Every reading adds a spark.</p>
        )}
        <Link className={`btn-link ${styles.cardLink}`} href="/campfire">
          See the Ignite campfire <Icon name="next" size={18} />
        </Link>
      </div>
    </section>
  );
}
