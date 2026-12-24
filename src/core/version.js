// ---------- version of the game and the address of its files ----------
// Raise BUILD for every version that goes live (phones keep old files otherwise); tools/build.py writes it into
// index.html and sw.js.
const BUILD = '27.0';
const fileUrl = path => 'assets/' + path + '?v=' + BUILD;
