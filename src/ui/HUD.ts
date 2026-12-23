/**
 * HUD manager for the overlay UI elements (input bars, shield health, battery, compass).
 */
import type { InputState } from '../core/InputManager';
import { StickMode, STICK_MODE_CONFIGS } from '../core/ControlMode';
import { setSwitch } from './Menu';

export class HUD {
  private barThr: HTMLElement | null;
  private valThr: HTMLElement | null;
  private barPit: HTMLElement | null;
  private valPit: HTMLElement | null;
  private barRol: HTMLElement | null;
  private valRol: HTMLElement | null;
  private barYaw: HTMLElement | null;
  private valYaw: HTMLElement | null;

  private healthFill: HTMLElement | null;
  private healthPct: HTMLElement | null;

  private osdBattery: HTMLElement | null;
  private osdBatteryLabel: HTMLElement | null;
  private osdBatteryVal: HTMLElement | null;
  private osdBatteryBadge: HTMLElement | null;
  private osdCompassVal: HTMLElement | null;

  private legendKeyThrottle: HTMLElement | null;
  private legendKeyYaw: HTMLElement | null;
  private legendKeyPitch: HTMLElement | null;
  private legendKeyRoll: HTMLElement | null;
  private stickModeSummary: HTMLElement | null;

  constructor() {
    this.barThr = document.getElementById('bar-thr');
    this.valThr = document.getElementById('val-thr');
    this.barPit = document.getElementById('bar-pit');
    this.valPit = document.getElementById('val-pit');
    this.barRol = document.getElementById('bar-rol');
    this.valRol = document.getElementById('val-rol');
    this.barYaw = document.getElementById('bar-yaw');
    this.valYaw = document.getElementById('val-yaw');

    this.healthFill = document.getElementById('health-fill');
    this.healthPct = document.getElementById('health-pct');

    this.osdBattery = document.getElementById('osd-battery');
    this.osdBatteryLabel = document.getElementById('osd-battery-label');
    this.osdBatteryVal = document.getElementById('osd-battery-val');
    this.osdBatteryBadge = document.getElementById('osd-battery-badge');
    this.osdCompassVal = document.getElementById('osd-compass-val');

    this.legendKeyThrottle = document.getElementById('legend-key-throttle');
    this.legendKeyYaw = document.getElementById('legend-key-yaw');
    this.legendKeyPitch = document.getElementById('legend-key-pitch');
    this.legendKeyRoll = document.getElementById('legend-key-roll');
    this.stickModeSummary = document.getElementById('stick-mode-summary');
  }

  private setBar(barEl: HTMLElement | null, valEl: HTMLElement | null, val: number): void {
    if (!barEl || !valEl) return;

    const pct = Math.abs(val) * 50;
    barEl.style.width = `${pct}%`;

    if (val >= 0) {
      barEl.style.left = '50%';
    } else {
      barEl.style.left = `${50 - pct}%`;
    }

    valEl.innerText = `${Math.round(val * 100)}%`;
  }

  /** Update input bars on the HUD. */
  public updateInputs(inputs: InputState): void {
    this.setBar(this.barThr, this.valThr, inputs.throttle);
    this.setBar(this.barPit, this.valPit, inputs.pitch);
    this.setBar(this.barRol, this.valRol, inputs.roll);
    this.setBar(this.barYaw, this.valYaw, inputs.yaw);
  }

  /** Update battery, unlimited battery mark and compass heading. */
  public updateMiniOSD(batteryPct: number, isInfiniteBattery: boolean, compassStr: string): void {
    if (this.osdBatteryVal) {
      this.osdBatteryVal.innerText = isInfiniteBattery ? '100%' : `${Math.round(batteryPct)}%`;
    }

    if (this.osdBatteryBadge) {
      this.osdBatteryBadge.style.display = isInfiniteBattery ? 'inline' : 'none';
    }

    const isLow = !isInfiniteBattery && batteryPct < 20;
    this.osdBattery?.classList.toggle('low', isLow);
    if (this.osdBatteryLabel) this.osdBatteryLabel.innerText = isLow ? 'Low battery' : 'Battery';
    setSwitch('btn-toggle-battery', isInfiniteBattery);

    if (this.osdCompassVal) {
      this.osdCompassVal.innerText = compassStr;
    }
  }

  /** Update the shield health bar. */
  public updateShieldHealth(shieldHealth: number): void {
    const health = Math.max(0, shieldHealth);
    if (this.healthFill) {
      this.healthFill.style.transform = `scaleX(${health / 100})`;
    }
    if (this.healthPct) {
      this.healthPct.innerText = `${Math.round(health)}%`;
    }
  }

  /** Update the stick mode choice and the key list in the menu. */
  public updateStickMode(mode: StickMode): void {
    const cfg = STICK_MODE_CONFIGS[mode];
    if (this.stickModeSummary) this.stickModeSummary.innerText = cfg.summary;

    if (this.legendKeyThrottle) this.legendKeyThrottle.innerText = cfg.legend.throttle;
    if (this.legendKeyYaw) this.legendKeyYaw.innerText = cfg.legend.yaw;
    if (this.legendKeyPitch) this.legendKeyPitch.innerText = cfg.legend.pitch;
    if (this.legendKeyRoll) this.legendKeyRoll.innerText = cfg.legend.roll;

    document.querySelectorAll('.stick-mode-btn').forEach((el) => {
      const btnMode = parseInt(el.getAttribute('data-mode') || '0', 10);
      el.classList.toggle('active', btnMode === mode);
      el.setAttribute('aria-pressed', String(btnMode === mode));
    });
  }
}
