/**
 * Menu dialog: a popover next to its button on wide screens, a bottom sheet on phones.
 */

/** Set a role="switch" row on or off. */
export function setSwitch(id: string, on: boolean): void {
  document.getElementById(id)?.setAttribute('aria-checked', String(on));
}

export function initMenu(onOpen: () => void): void {
  const menu = document.getElementById('menu-dialog') as HTMLDialogElement | null;
  if (!menu) return;

  document.querySelectorAll<HTMLElement>('[data-menu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.getBoundingClientRect();
      menu.style.setProperty('--menu-top', `${Math.round(box.bottom + 8)}px`);
      menu.style.setProperty('--menu-right', `${Math.round(window.innerWidth - box.right)}px`);
      onOpen();
      menu.showModal();
    });
  });

  // A click on the backdrop lands on the dialog itself
  menu.addEventListener('click', (e) => {
    if (e.target === menu) menu.close();
  });

  // Close for actions, and for fullscreen because it would cover an open dialog
  for (const id of ['btn-restart', 'btn-fullscreen']) {
    document.getElementById(id)?.addEventListener('click', () => menu.close());
  }

  document.getElementById('btn-flight-data')?.addEventListener('click', () => {
    const show = document.getElementById('flight-data')?.classList.toggle('hidden') === false;
    setSwitch('btn-flight-data', show);
  });
}
