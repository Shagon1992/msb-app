import { client } from './supabase.js';
import { renderChords } from './chord-utils.js';

const urlParams = new URLSearchParams(window.location.search);
const songId = urlParams.get('id');

let originalContent = '';
let currentTranspose = 0;
let currentFontSize = 15;
let scrollInterval = null;
let currentSpeed = 0;
let saveTransposeTimer = null;

const chordDisplay = document.getElementById('chord-display');
const transValEl = document.getElementById('trans-val');
const headerTitle = document.getElementById('header-title');

function updateDisplay() {
  transValEl.textContent = (currentTranspose > 0 ? '+' : '') + currentTranspose;
  chordDisplay.style.fontSize = currentFontSize + 'px';
  chordDisplay.innerHTML = renderChords(originalContent, currentTranspose);
}

async function loadSong() {
  if (!songId) {
    headerTitle.textContent = 'ID lagu tidak valid';
    return;
  }
  const { data, error } = await client.from('songs').select('*').eq('id', songId).single();
  if (error || !data) {
    headerTitle.textContent = 'Lagu tidak ditemukan';
    console.error(error);
    return;
  }

  headerTitle.textContent = data.judul_lengkap;
  document.title = data.judul_lengkap + ' - MSB';
  originalContent = data.konten_chord;
  currentTranspose = data.transpose || 0;
  document.getElementById('edit-link').href = '/edit.html?id=' + data.id;
  document.getElementById('content').style.display = 'block';
  updateDisplay();
}

function saveTransposeDebounced() {
  clearTimeout(saveTransposeTimer);
  saveTransposeTimer = setTimeout(async () => {
    await client.from('songs').update({ transpose: currentTranspose }).eq('id', songId);
  }, 600);
}

document.getElementById('trans-up').addEventListener('click', () => {
  currentTranspose++;
  updateDisplay();
  saveTransposeDebounced();
});
document.getElementById('trans-down').addEventListener('click', () => {
  currentTranspose--;
  updateDisplay();
  saveTransposeDebounced();
});
document.getElementById('font-up').addEventListener('click', () => {
  if (currentFontSize < 30) { currentFontSize++; updateDisplay(); }
});
document.getElementById('font-down').addEventListener('click', () => {
  if (currentFontSize > 10) { currentFontSize--; updateDisplay(); }
});

// Toggle bottom actions
const bottomActions = document.getElementById('bottom-actions');
const toggleActionsBtn = document.getElementById('toggle-actions');
toggleActionsBtn.addEventListener('click', () => {
  bottomActions.classList.toggle('hidden');
  toggleActionsBtn.textContent = bottomActions.classList.contains('hidden')
    ? '▲ Tampilkan' : '▼ Sembunyikan';
});

// Toggle sidebar
const sidebar = document.getElementById('sidebar');
const toggleBtn = document.getElementById('toggle-sidebar');
toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('hidden');
  toggleBtn.classList.toggle('hidden');
  toggleBtn.textContent = sidebar.classList.contains('hidden') ? '◀' : '▶';
});

// Auto-scroll
const eqBars = document.querySelectorAll('.eq-bar');
const stopBtn = document.getElementById('eq-stop');

function stopScrolling() {
  if (scrollInterval) clearInterval(scrollInterval);
  scrollInterval = null;
  currentSpeed = 0;
  eqBars.forEach((bar) => bar.classList.remove('active'));
}

function startScrolling(speed) {
  if (scrollInterval) clearInterval(scrollInterval);
  currentSpeed = speed;
  eqBars.forEach((bar) => {
    if (parseInt(bar.dataset.speed) <= speed) bar.classList.add('active');
    else bar.classList.remove('active');
  });
  const intervalMs = 100 - speed * 10;
  const pixels = 1 + (speed > 4 ? 1 : 0);
  scrollInterval = setInterval(() => {
    window.scrollBy(0, pixels);
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 10) stopScrolling();
  }, intervalMs);
}

eqBars.forEach((bar) => {
  bar.addEventListener('click', () => {
    const speed = parseInt(bar.dataset.speed);
    if (currentSpeed === speed) stopScrolling();
    else startScrolling(speed);
  });
});
stopBtn.addEventListener('click', stopScrolling);

// Delete
document.getElementById('delete-btn').addEventListener('click', async () => {
  if (!confirm('Hapus lagu ini?')) return;
  await client.from('songs').delete().eq('id', songId);
  window.location.href = '/index.html';
});

loadSong();