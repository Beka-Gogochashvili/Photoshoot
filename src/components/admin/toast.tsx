"use client";

import { useEffect, useState } from "react";

const DONE = "framespot:admin-done";
/** Shows a short message after something worked, wherever the admin is by then. */
export const announce = (text: string) => window.dispatchEvent(new CustomEvent(DONE, { detail: text }));
/** Runs `listen` each time something was changed. Returns the way to stop. */
export function onChange(listen: (text: string) => void) {
  const run = (e: Event) => listen((e as CustomEvent<string>).detail);
  window.addEventListener(DONE, run);
  return () => window.removeEventListener(DONE, run);
}

export function Toast() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const stop = onChange((message) => {
      setText(message);
      clearTimeout(timer);
      timer = setTimeout(() => setText(""), 5000);
    });
    return () => { stop(); clearTimeout(timer); };
  }, []);
  return <p role="status" className="adm-toast">{text}</p>;
}
