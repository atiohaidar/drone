/**
 * Screens UI overlays helper to show/hide modals (Start, Game Over, Victory).
 */

import type { EnvironmentType } from '../core/GameStateManager';

/** Mark the chosen arena card. */
export function markArena(env: EnvironmentType): void {
  for (const id of ['outdoor', 'indoor', 'train']) {
    const card = document.getElementById(`btn-env-${id}`);
    card?.classList.toggle('active', id === env);
    card?.setAttribute('aria-pressed', String(id === env));
  }
}

export function showStartScreen(currentEnv: EnvironmentType): void {
  markArena(currentEnv);

  document.getElementById('screen-start')?.classList.remove('hidden');
  document.getElementById('screen-gameover')?.classList.add('hidden');
  document.getElementById('screen-victory')?.classList.add('hidden');
}

export function hideAllScreens(): void {
  document.getElementById('screen-start')?.classList.add('hidden');
  document.getElementById('screen-gameover')?.classList.add('hidden');
  document.getElementById('screen-victory')?.classList.add('hidden');
}
