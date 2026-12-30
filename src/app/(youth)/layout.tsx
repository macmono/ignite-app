import { YouthTabs } from "@/components/youth-tabs";

// Every page in here also calls requireYouth() itself: the layout is not the security check.
export default function YouthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="youth-shell">
      <main className="page youth-main">{children}</main>
      <YouthTabs />
    </div>
  );
}
