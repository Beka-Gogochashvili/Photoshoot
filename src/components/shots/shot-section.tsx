import { NavLink } from "@/components/nav-link";
import type { I18n } from "@/lib/locale";
import { listShots } from "@/modules/photos/shots";
import { ShotRail } from "./shot-rail";

/** "Shot at FrameSpot" on the home page: the first photographs of the gallery. Too few to fill one page of six: no section. */
export async function ShotSection({ i18n }: { i18n: I18n }) {
  const { shots, demo } = (await listShots(i18n)).home;
  if (shots.length < 6) return null;
  const copy = i18n.copy.shots;

  return (
    <section id="shot" aria-labelledby="shot-title" className="st">
      <div className="st-copy" data-reveal="">
        <h2 id="shot-title" lang="en" className="st-title"><i>{copy.lead}</i> FrameSpot</h2>
        <p className="st-label">{copy.label}{demo && ` ·\u00a0${copy.demo}`}</p>
        <p className="st-intro">{copy.intro}</p>
      </div>
      <ShotRail shots={shots} copy={copy} />
      <NavLink href="/shot-at-framespot" className="st-cta">
        <span>
          {copy.cta}
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 19 19 5M6 5h13v13" /></svg>
        </span>
      </NavLink>
    </section>
  );
}
