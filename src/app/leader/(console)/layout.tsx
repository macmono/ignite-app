import { LeaderNav } from "@/components/leader-nav";
import { Brand } from "../../brand";

// Every page in here also calls requireLeader() itself: the layout is not the security check.
// Wide screens: a sidebar on the left. Phones: the nav is a see-through bar fixed to the bottom.
// Sign out lives at the bottom of leader Home only.
export default function LeaderConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="leader-shell">
      <aside className="leader-aside">
        <Brand sub="Leaders" />
        <LeaderNav />
      </aside>
      <main className="leader-main">{children}</main>
    </div>
  );
}
