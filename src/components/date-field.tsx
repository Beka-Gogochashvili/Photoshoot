"use client";

import { useState } from "react";

/** Native date input that shows a plain "Select date" label until a date is picked or it has focus. */
export function DateField({ name, defaultValue, placeholder, className, describedBy, placeholderClassName = "gr-control" }: { name: string; defaultValue?: string; placeholder: string; className: string; describedBy?: string; placeholderClassName?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [focused, setFocused] = useState(false);
  const showLabel = !value && !focused;
  return (
    <span className="date-field relative flex items-center">
      <input
        type="date"
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-describedby={describedBy}
        className={`${className} ${showLabel ? "text-transparent" : ""}`}
      />
      {showLabel && (
        <span aria-hidden="true" className={`${placeholderClassName} pointer-events-none absolute inset-y-0 left-0 flex items-center`}>
          {placeholder}
        </span>
      )}
    </span>
  );
}
