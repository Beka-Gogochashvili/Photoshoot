/** Opens a dialog of /spaces. The scrollbar goes while the page is locked, so its width is kept first (--bar, spaces.css). */
export function openDialog(dialog: HTMLDialogElement) {
  const page = document.documentElement;
  // The date dialog can open over the filter dialog: the page is locked already then.
  if (!document.querySelector("dialog[open]")) page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
  dialog.showModal();
}
