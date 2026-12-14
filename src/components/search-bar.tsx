import { copy, tx } from "@/lib/locale";
import { districts, styles } from "@/modules/taxonomy/data";

const fieldClass =
  "flex flex-col gap-1 px-6 py-4 border-b border-bone md:border-b-0 md:border-r last:border-r-0";
const selectClass = "w-full appearance-none bg-transparent text-base outline-none cursor-pointer";

/** Plain GET form to /spaces: works without JavaScript and keeps filters in the URL. */
export function SearchBar() {
  return (
    <form action="/spaces" className="grid bg-surface shadow-[0_1px_0_var(--color-line)] md:grid-cols-[1.3fr_1fr_1fr_0.8fr_auto]">
      <label className={fieldClass}>
        <span className="label">{copy.search.style}</span>
        <select name="style" className={selectClass} defaultValue="">
          <option value="">{copy.search.stylePlaceholder}</option>
          {styles.map((s) => (
            <option key={s.slug} value={s.slug}>{tx(s.label)}</option>
          ))}
        </select>
      </label>
      <label className={fieldClass}>
        <span className="label">{copy.search.district}</span>
        <select name="district" className={selectClass} defaultValue="">
          <option value="">{copy.search.districtPlaceholder}</option>
          {districts.map((d) => (
            <option key={d.slug} value={d.slug}>{tx(d.label)}</option>
          ))}
        </select>
      </label>
      <label className={fieldClass}>
        <span className="label">{copy.search.date}</span>
        <input type="date" name="date" className="bg-transparent text-base outline-none" />
      </label>
      <label className={fieldClass}>
        <span className="label">{copy.search.guests}</span>
        <input type="number" name="guests" min={1} max={100} placeholder="2" className="w-full bg-transparent text-base outline-none" />
      </label>
      <button type="submit" className="bg-terracotta px-10 py-4 text-base text-white hover:bg-terracotta-dark">
        {copy.search.submit}
      </button>
    </form>
  );
}
