export function Brand({ sub = "Cabramatta Baptist Church" }: { sub?: string }) {
  return (
    <div className="brand">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z" />
      </svg>
      <div>
        <b>IGNITE</b>
        <small>{sub}</small>
      </div>
    </div>
  );
}
