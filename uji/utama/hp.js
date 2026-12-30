const tunggu = ms => new Promise(r => setTimeout(r, ms));
while (!document.getElementById('load').hidden) await tunggu(100);
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
Tempat.kunciMutu(0, 0.6);
const h = {},
  ada = () => !document.getElementById('sl').hidden;
h.awal = ada();
D.menu = false;
D.auto = false;
if (ARG.pandang > 0) act('cam');
if (ARG.pandang > 1) act('cam');
for (let i = 0; i < 8; i++) {
  frame();
  await tunggu(40);
}
const kb = (j, c) => dispatchEvent(new KeyboardEvent(j, { code: c, bubbles: true }));
const e = document.getElementById('sr'),
  r = e.getBoundingClientRect(),
  T = (t, y) =>
    e.dispatchEvent(
      new PointerEvent(t, {
        pointerType: 'touch',
        pointerId: 7,
        clientX: r.left + r.width / 2,
        clientY: r.top + y,
        bubbles: true,
      }),
    );
e.setPointerCapture = () => {};
e.hasPointerCapture = () => true;
const x0 = D.p.x,
  z = D.p.z;
T('pointerdown', 4);
for (let i = 0; i < 60; i++) fly(1 / 60);
h.majuLewatJoystick = Math.hypot(D.p.x - x0, D.p.z - z);
h.tongkat = stick.r;
T('pointerup', 4);
document.getElementById('kecepatan').children[2].click();
fly(1 / 60);
h.mode = Tempat.modul.kendali.keadaan.mode;
sentuh(false);
h.setelahTombol = ada();
document
  .getElementById('c')
  .dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
h.setelahSentuh = ada();
for (let i = 0; i < 3; i++) frame();
h.masalah = Tempat.masalah;
return h;
