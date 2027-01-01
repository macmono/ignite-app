import { IgniteMark } from "@/components/ignite-mark";

export function Brand({ sub = "Cabramatta Baptist Church" }: { sub?: string }) {
  return (
    <div className="brand">
      <IgniteMark size={34} outline="#4a3628" />
      <div>
        <b>IGNITE</b>
        <small>{sub}</small>
      </div>
    </div>
  );
}
