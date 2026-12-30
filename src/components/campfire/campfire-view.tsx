import "server-only";
import { LEVEL_LINES, LEVEL_WORDS, fireLabel, loadCampfire } from "@/lib/campfire";
import { supabaseServer } from "@/lib/supabase/server";
import { Fire } from "./fire";
import styles from "./campfire.module.css";

/**
 * The Ignite campfire and each fellowship group's fire, in the groups' normal order
 * (never by size). Shared by /campfire and /leader/campfire. Reads the session, so
 * render it inside <Suspense>, after requireYouth() or requireLeader().
 */
export async function CampfireView() {
  const campfire = await loadCampfire(await supabaseServer());

  return (
    <>
      <section className={`card soft ${styles.ignite}`} aria-labelledby="ignite-fire">
        <Fire level={campfire.ignite} size="large" label={fireLabel("The Ignite fire", campfire.ignite)} />
        <h2 id="ignite-fire">Ignite</h2>
        <p className={styles.words}>{LEVEL_WORDS[campfire.ignite]}</p>
        <p className="m">{LEVEL_LINES[campfire.ignite]}</p>
      </section>

      <section className="col" aria-labelledby="group-fires">
        <h2 id="group-fires">Fellowship groups</h2>
        {campfire.groups.length === 0 ? (
          <div className="card soft"><p>Group fires will show here once young people have joined.</p></div>
        ) : (
          <ul className={styles.groups}>
            {campfire.groups.map((g) => (
              <li key={g.groupId} className={g.isMine ? styles.mine : undefined}>
                <Fire
                  level={g.level}
                  label={fireLabel(g.isMine ? "Your group’s fire" : `The ${g.name} fire`, g.level)}
                />
                <div className={styles.text}>
                  <b className={styles.name}>{g.name}</b>
                  <span className="m">{LEVEL_WORDS[g.level]}</span>
                  {g.isMine && <span className={`tag ${styles.yours}`}>Your group</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
