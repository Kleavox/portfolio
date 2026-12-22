function toneOf(status: string): string {
  if (status.includes("archived")) return "bg-quiet";
  if (/daily use|shipped|released/.test(status)) return "bg-ok";
  return "bg-info";
}

export default function Status({ status }: { status: string }) {
  return (
    <span className="kvx-ui inline-flex items-center gap-2 rounded-full border border-line px-2.5 py-0.5 text-sm text-muted">
      <span aria-hidden="true" className={`size-2 rounded-full ${toneOf(status)}`} />
      {status}
    </span>
  );
}
