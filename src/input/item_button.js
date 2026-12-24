// ---------- input: item button + key ----------
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', TOUCH);
$('tip').innerHTML = TOUCH
  ? 'Links: Daumen-Stick (nur seitlich) · Rechts: Gas und Drift · darüber: Item · AUTO über GAS: Gas von allein<br>Drift loslassen = Drift-Turbo · in der Luft Drift tippen = Landeboost'
  : 'Pfeiltasten oder A/D: Lenken · W: Gas · S: Bremse · Leertaste: Drift (in der Luft: Trick) · E: Item · G: Auto-Gas · P: Pause';
$('pHelp').innerHTML = $('tip').innerHTML;
addEventListener('keydown', e => {
  if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) useItem(st);
});
