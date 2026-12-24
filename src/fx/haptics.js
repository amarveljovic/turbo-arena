// ---------- what the hand feels: a short vibration per moment (ms on, off, on ...) ----------
// Android phones can do it. iPhones do not let a web page vibrate: there the same moments are carried by camera shake,
// freeze frames and sound alone.
const BUZZ = {
  level: [12],
  turbo: [18, 28, 30],
  pad: [22],
  trick: [10],
  land: [18],
  wall: [28],
  item: [10],
  light: [40],
  medium: [60, 40, 50],
  heavy: [90, 40, 70],
  go: [35],
  warn: [40, 50, 40]
};
const canBuzz = typeof navigator.vibrate === 'function';
const buzz = name => {
  if (canBuzz && SAVE.d.buzz !== false && !PAUSED) navigator.vibrate(BUZZ[name]);
};
