/** The admin panel's own icon set: 24px grid, 1.65 stroke (the approved prototype's). */
const paths = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  bookings: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 15h3M14 15h3" /></>,
  finances: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M8 15h3M14 15h3" /></>,
  photo: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m4 17 5-5 4 4 3-3 5 5" /></>,
  noImage: <><path d="M8 4h11a2 2 0 0 1 2 2v11M17 20H5a2 2 0 0 1-2-2V6" /><path d="m4 17 5-5 4 4M3 3l18 18" /></>,
  spaces: <><path d="m3 11 9-8 9 8v9H3z" /><path d="M9 20v-6h6v6" /></>,
  shoot: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M7 7l2-3h6l2 3" /><circle cx="12" cy="13.5" r="3" /></>,
  disputes: <path d="M4 4h16v13H9l-5 4zM12 7v4M12 13v1" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  reports: <path d="M4 3v17h17M9 15V9M14 15V5M19 15v-4" />,
  settings: <path d="M3 6h18M6 12h12M9 18h6" />,
  filter: <path d="M3 6h18M6 12h12M9 18h6" />,
  users: <><circle cx="10" cy="7" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  sessions: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  accounts: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3M13 10l2 2" /></>,
  verification: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z" /><path d="m8 12 3 3 5-6" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M15 15l-3-3 3-3" /></>,
  menu: <path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />,
  site: <path d="M13 4h7v7M20 4l-9 9M10 5H5v15h15v-5" />,
  up: <path d="m7 14.5 5-5 5 5" />,
  down: <path d="m7 9.5 5 5 5-5" />,
  left: <path d="m14.5 7-5 5 5 5" />,
  right: <path d="m9.5 7 5 5-5 5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  add: <path d="M12 5v14M5 12h14" />,
  edit: <path d="m4.5 19.5 1-4.5L16 4.5l3.5 3.5L9 18.5ZM13.5 7l3.5 3.5" />,
  delete: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.25 10.5v5.5M13.75 10.5v5.5" />,
  download: <path d="M12 4v11M7.5 11 12 15.5 16.5 11M4.5 19.5h15" />,
  check: <path d="m5 12 4 4L19 6" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.75v.5" /></>,
};
export type AdminIconName = keyof typeof paths;

export function AdminIcon({ name, size = 18 }: { name: AdminIconName; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
  );
}
