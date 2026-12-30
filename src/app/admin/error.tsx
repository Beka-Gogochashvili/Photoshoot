"use client";

import { useEffect } from "react";

// Not from the dictionaries: they would send all of the site's text to the browser for these three lines.
const text = {
  en: { title: "This page didn't load", body: "The database may be out of reach. Your data is safe; try again in a moment.", retry: "Try again" },
  ka: { title: "გვერდი ვერ ჩაიტვირთა", body: "შესაძლოა, მონაცემთა ბაზასთან კავშირი არ არის. მონაცემები დაცულია; სცადე ცოტა ხანში.", retry: "ხელახლა ცდა" },
};

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const copy = text[document.documentElement.lang === "en" ? "en" : "ka"];
  return (
    <div role="alert" className="adm-page">
      <div className="adm-head"><div><h1>{copy.title}</h1></div></div>
      <p className="adm-note">{copy.body}</p>
      <button type="button" onClick={() => retry()} className="adm-btn self-start" data-kind="main">{copy.retry}</button>
    </div>
  );
}
