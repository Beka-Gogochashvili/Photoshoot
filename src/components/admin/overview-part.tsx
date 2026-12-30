"use client";

import { catchError, type ErrorInfo } from "next/error";

/** Keeps a part of the overview that fails from taking the rest of the page with it. */
export const OverviewPart = catchError(function Failed({ failed, retry: label }: { failed: string; retry: string }, { retry }: ErrorInfo) {
  return (
    <div role="alert" className="adm-empty">
      <strong>{failed}</strong>
      <button type="button" onClick={() => retry()} className="adm-btn">{label}</button>
    </div>
  );
});
