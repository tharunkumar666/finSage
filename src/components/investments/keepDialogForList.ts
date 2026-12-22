/** Give this to the surrounding dialog: Escape closes an open list first, then the dialog. */
export const keepDialogForList = (event: KeyboardEvent) => {
  if (event.target instanceof HTMLElement && event.target.getAttribute('aria-expanded') === 'true') event.preventDefault();
};
