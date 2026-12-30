/** Records that open in a dialog: `#booking-<id>` in the address, on any admin page. Plain, so the server and the browser share it. */
export const RECORD_KINDS = ["booking", "space", "partner", "user"] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export function parseRecord(hash: string): { kind: RecordKind; id: string } | null {
  const [, kind, id] = /^#(\w+)-([0-9a-f]{24})$/.exec(hash) ?? [];
  return RECORD_KINDS.includes(kind as RecordKind) ? { kind: kind as RecordKind, id } : null;
}
