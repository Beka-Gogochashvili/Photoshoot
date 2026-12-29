"use client";

import type { ComponentProps } from "react";
import { AdminAction } from "@/components/admin/action";

/** Deletes the space or partner that is open in the record dialog, and closes the dialog. The page underneath stays. */
export function DeleteRecord({ action, ...props }: ComponentProps<typeof AdminAction>) {
  return (
    <AdminAction
      {...props}
      action={async () => {
        const failed = await action();
        if (failed) return failed;
        document.querySelector<HTMLDialogElement>(".adm-dialog[open]")?.close();
      }}
    />
  );
}
