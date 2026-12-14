"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fmt } from "@/i18n/format";

interface PackageOption {
  id: string;
  name: string;
  hours: number;
  price: number;
}

interface Props {
  hourlyRate: number;
  minHours: number;
  bookingMode: "instant" | "request";
  policy: string;
  packages: PackageOption[];
  copy: Dictionary["booking"];
}

const START_TIMES = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

/** Visual booking widget. Price math is real; submitting arrives with the booking engine (Phase 4). */
export function BookingPanel({ hourlyRate, minHours, bookingMode, policy, packages, copy }: Props) {
  const [mode, setMode] = useState<"hourly" | "package">("hourly");
  const [hours, setHours] = useState(minHours);
  const [packageId, setPackageId] = useState(packages[0]?.id);

  const selectedPackage = packages.find((p) => p.id === packageId);
  const total = mode === "hourly" ? hourlyRate * hours : (selectedPackage?.price ?? 0);

  const tab = (active: boolean) =>
    `flex-1 py-3 text-[15px] ${active ? "bg-ink text-paper" : "bg-transparent text-ink hover:bg-bone"}`;

  return (
    <aside className="flex flex-col gap-5 border border-line bg-surface p-7">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[40px] leading-none">{hourlyRate} ₾</span>
        <span className="text-graphite">
          {copy.perHour} · {fmt(copy.minHours, { count: minHours })}
        </span>
      </div>

      {packages.length > 0 && (
        <div className="flex border border-ink" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "hourly"} className={tab(mode === "hourly")} onClick={() => setMode("hourly")}>
            {copy.hourly}
          </button>
          <button type="button" role="tab" aria-selected={mode === "package"} className={tab(mode === "package")} onClick={() => setMode("package")}>
            {copy.packages}
          </button>
        </div>
      )}

      <label className="flex flex-col gap-1 border-b border-line pb-3">
        <span className="label">{copy.date}</span>
        <input type="date" className="bg-transparent outline-none" />
      </label>

      <label className="flex flex-col gap-1 border-b border-line pb-3">
        <span className="label">{copy.start}</span>
        <select className="bg-transparent outline-none" defaultValue="10:00">
          {START_TIMES.map((time) => <option key={time}>{time}</option>)}
        </select>
      </label>

      {mode === "hourly" ? (
        <div className="flex items-center justify-between border-b border-line pb-3">
          <span className="label">{copy.duration}</span>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="−1" disabled={hours <= minHours} onClick={() => setHours((h) => h - 1)} className="size-9 border border-line text-lg hover:border-ink disabled:opacity-40">−</button>
            <span className="w-20 text-center">{hours} {copy.hoursUnit}</span>
            <button type="button" aria-label="+1" disabled={hours >= 12} onClick={() => setHours((h) => h + 1)} className="size-9 border border-line text-lg hover:border-ink disabled:opacity-40">+</button>
          </div>
        </div>
      ) : (
        <fieldset className="flex flex-col gap-2 border-b border-line pb-3">
          {packages.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center justify-between gap-3 text-[15px]">
              <span className="flex items-center gap-2.5">
                <input type="radio" name="package" checked={packageId === p.id} onChange={() => setPackageId(p.id)} className="accent-terracotta" />
                {p.name} · {p.hours} {copy.hoursUnit}
              </span>
              <span>{p.price} ₾</span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="flex justify-between text-[15px]">
        <span>{mode === "hourly" ? `${hourlyRate} ₾ × ${hours} ${copy.hoursUnit}` : selectedPackage?.name}</span>
        <span>{total} ₾</span>
      </div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-medium">
        <span>{copy.total}</span>
        <span>{total} ₾</span>
      </div>

      <button type="button" className="bg-terracotta py-4 text-[17px] text-white hover:bg-terracotta-dark" onClick={() => alert(copy.notLive)}>
        {bookingMode === "instant" ? copy.instant : copy.request}
      </button>
      <p className="text-center text-[13px] text-graphite">
        {bookingMode === "request" ? `${copy.requestNote} ` : ""}
        {policy}
      </p>
    </aside>
  );
}
