import { LeaderNav } from "@/components/leader-nav";
import { Icon } from "@/components/icon";
import { Brand } from "../../brand";
import { leaderSignOut } from "../sign-in/actions";

// Every page in here also calls requireLeader() itself: the layout is not the security check.
export default function LeaderConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="leader-shell">
      <aside className="leader-aside">
        <Brand sub="Leaders" />
        <LeaderNav />
        <form action={leaderSignOut}>
          <button className="btn-link row leader-signout"><Icon name="logout" /> Sign out</button>
        </form>
      </aside>
      <main className="leader-main">{children}</main>
    </div>
  );
}
