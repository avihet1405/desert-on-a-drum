// The drum's own eight notes (Hz): the frequencies of its first modes, so each one makes a clear figure.
export const NOTES = [98, 156.1, 209.3, 225, 260, 285.9, 309.2, 343];
const at = (r, deg) => ({ x: r * Math.cos(deg * Math.PI / 180), z: r * Math.sin(deg * Math.PI / 180) });
// Seven things that fell into the drum. Sizes in metres (1:200). Each lies where its own note shakes the skin hardest.
export const THINGS = [
  { id: 'marble', ...at(19, -70), r: 1.6, top: 3.0, note: 1 },
  { id: 'button', ...at(23.8, 205), r: 1.7, top: .55, note: 2 },
  { id: 'ring', ...at(1.5, 90), r: 1.9, top: .6, note: 3 },
  { id: 'key', ...at(26.3, 20), r: 2.4, top: .8, note: 4 },
  { id: 'tooth', ...at(10.5, 130), r: 1.0, top: 1.2, note: 5 },
  { id: 'coin', ...at(28, 75), r: 2.2, top: .42, note: 6 },
  { id: 'pencil', ...at(14.5, -5), r: 2.0, top: 1.4, note: 7 },
];
