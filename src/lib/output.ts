export function formatKstDate(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });
}

export function jsonOut(data: unknown): void {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}

export function table(rows: Array<Record<string, string | number | null | undefined>>, columns?: string[]): void {
  if (rows.length === 0) {
    console.log("(no rows)");
    return;
  }
  const cols = columns ?? Object.keys(rows[0]!);
  const widths = cols.map(c => Math.max(c.length, ...rows.map(r => String(r[c] ?? "").length)));
  const fmt = (vals: (string | number | null | undefined)[]) =>
    vals.map((v, i) => String(v ?? "").padEnd(widths[i]!)).join("  ");
  console.log(fmt(cols));
  console.log(widths.map(w => "─".repeat(w)).join("  "));
  for (const r of rows) console.log(fmt(cols.map(c => r[c])));
}
