export const NOTES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

const CHORD_WITH_PUNCT_REGEX = /([\(\[]*)([A-G][#b]?(?:m|maj|min|m7|m9|dim|aug|sus|add|M|7|9|11|13|6|5|\+|-)*(?:\/[A-G][#b]?)?)(?=\W|$)([\)\]\.\,\-\:]*)/g;

const BASE_CHORD_REGEX = /^([A-G])([#b]?)(m|maj|min|m7|m9|dim|aug|sus|add|M|7|9|11|13|6|5|\+|-)?[0-9]*(?:\/[A-G][#b]?)?$/;

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function transposeChord(chord, semitones) {
  if (semitones === 0) return chord;
  const match = chord.match(/^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/);
  if (!match) return chord;
  const [, root, quality, bass] = match;

  function shiftNote(note) {
    const flatToSharp = { Db:'C#', Eb:'D#', Gb:'F#', Ab:'G#', Bb:'A#' };
    if (flatToSharp[note]) note = flatToSharp[note];
    const index = NOTES.indexOf(note);
    if (index === -1) return note;
    let newIndex = (index + semitones) % 12;
    if (newIndex < 0) newIndex += 12;
    return NOTES[newIndex];
  }

  return shiftNote(root) + quality + (bass ? '/' + shiftNote(bass) : '');
}

function processToken(tok, transpose) {
  if (/^\s+$/.test(tok)) return tok;

  let match;
  let hasChord = false;
  let result = '';
  let lastIndex = 0;

  CHORD_WITH_PUNCT_REGEX.lastIndex = 0;

  while ((match = CHORD_WITH_PUNCT_REGEX.exec(tok)) !== null) {
    const [, prefix, chordStr, suffix] = match;
    if (BASE_CHORD_REGEX.test(chordStr)) {
      hasChord = true;
      result += escapeHtml(tok.substring(lastIndex, match.index));
      const finalChord = transpose === 0 ? chordStr : transposeChord(chordStr, transpose);
      result += `${escapeHtml(prefix)}<span class="chord">${escapeHtml(finalChord)}</span>${escapeHtml(suffix)}`;
      lastIndex = CHORD_WITH_PUNCT_REGEX.lastIndex;
    }
  }

  if (hasChord) {
    result += escapeHtml(tok.substring(lastIndex));
    return result;
  }
  return `<span class="lyric">${escapeHtml(tok)}</span>`;
}

export function renderChords(text, transpose = 0) {
  const cleanText = text.split('\n').map((line) => line.trimEnd()).join('\n');
  const lines = cleanText.split('\n');
  return lines
    .map((line) => {
      if (!line.trim()) return `<div class="line-row">&nbsp;</div>`;
      const tokens = line.split(/(\s+)/);
      const parsedLine = tokens
        .map((tok) => (/^\s+$/.test(tok) ? tok : processToken(tok, transpose)))
        .join('');
      return `<div class="line-row">${parsedLine}</div>`;
    })
    .join('');
}