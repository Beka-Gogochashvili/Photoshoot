"use server";

import type { ReactNode } from "react";
import { BookingRecord } from "@/components/admin/records/booking";
import { PartnerRecord } from "@/components/admin/records/partner";
import { SpaceRecord } from "@/components/admin/records/space";
import { UserRecord } from "@/components/admin/records/user";
import { parseRecord, type RecordKind } from "@/components/admin/record-link";
import { getAdmin } from "@/lib/auth";

export interface OpenedRecord { title: string; body: ReactNode }

/** Reads one record for the dialog. A Server Action because the dialog opens over any page without loading that page again. Changes nothing. */
export async function openRecord(kind: RecordKind, id: string): Promise<OpenedRecord | null> {
  if (!(await getAdmin(false)) || !parseRecord(`#${kind}-${id}`)) return null;
  switch (kind) {
    case "booking": return BookingRecord(id);
    case "space": return SpaceRecord(id);
    case "partner": return PartnerRecord(id);
    case "user": return UserRecord(id);
  }
}
