import { client, WORKER_URL } from './supabase.js';
import { renderChords } from './chord-utils.js';

const statusEl = document.getElementById('status');
const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const actions = document.getElementById('actions');
const urlInput = document.getElementById('url-input');
const judulInput = document.getElementById('judul-input');
const kontenInput = document.getElementById('konten-input');
const previewEl = document.getElementById('preview');

function showStatus(msg, type = 'info') {
  statusEl.textContent = msg;
  statusEl.className = 'status ' + type;
  statusEl.classList.remove('hidden');
}
function hideStatus() { statusEl.classList.add('hidden'); }

// Normalisasi URL: buang trailing slash, query, hash, lowercase host
function normalizeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    const path = u.pathname.replace(/\/+$/, '');
    return `${u.protocol}//${u.hostname.toLowerCase()}${path}`;
  } catch {
    return raw.trim();
  }
}

// Cek duplikat di database (frontend only)
async function checkDuplicate(url) {
  const normalized = normalizeUrl(url);
  const { data, error } = await client
    .from('songs')
    .select('id, judul_lengkap, sumber_url')
    .not('sumber_url', 'is', null);

  if (error) throw error;
  if (!data) return null;

  const found = data.find(
    (s) => s.sumber_url && normalizeUrl(s.sumber_url) === normalized
  );
  return found || null;
}

// Tampilkan status duplikat dengan link ke lagu
function showDuplicateStatus(dup, prefixText) {
  statusEl.className = 'status error';
  statusEl.classList.remove('hidden');
  statusEl.innerHTML = `
    ${prefixText}: "<strong>${escapeHtml(dup.judul_lengkap)}</strong>".
    <a href="/detail.html?id=${dup.id}" 
       style="color:var(--accent); font-weight:700; text-decoration:underline;">
      Lihat lagu →
    </a>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

document.getElementById('fetch-btn').addEventListener('click', async () => {
  const url = urlInput.value.trim();
  if (!url || !url.includes('chordtela.com')) {
    showStatus('Masukkan link ChordTela yang valid.', 'error');
    return;
  }

  const btn = document.getElementById('fetch-btn');
  btn.disabled = true;
  btn.textContent = 'Memeriksa...';
  showStatus('Memeriksa duplikat...');

  // === CEK DUPLIKAT SEBELUM FETCH ===
  try {
    const dup = await checkDuplicate(url);
    if (dup) {
      showDuplicateStatus(dup, 'Lagu ini sudah pernah ditambahkan');
      btn.disabled = false;
      btn.textContent = 'Ambil dari ChordTela';
      return;
    }
  } catch (err) {
    showStatus('Gagal cek duplikat: ' + err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Ambil dari ChordTela';
    return;
  }

  // === FETCH DARI CHORDTELA ===
  btn.textContent = 'Mengambil...';
  showStatus('Menghubungi ChordTela...');
  try {
    const res = await fetch(WORKER_URL + '?url=' + encodeURIComponent(url));
    if (!res.ok) throw new Error('Proxy gagal: ' + res.status);
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const bcurrent = doc.querySelector('.bcurrent');
    const judul = bcurrent ? bcurrent.textContent.trim() : '';
    const telabox = doc.querySelector('.telabox');
    if (!telabox) throw new Error('Struktur ChordTela tidak dikenali.');
    const clone = telabox.cloneNode(true);
    const clean = clone.querySelector('.clean-lyrics-content');
    if (clean) clean.remove();
    clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    const konten = clone.textContent.replace(/\n{3,}/g, '\n\n').trim();

    judulInput.value = judul;
    kontenInput.value = konten;
    previewEl.innerHTML = renderChords(konten, 0);
    step1.classList.add('hidden');
    step2.classList.remove('hidden');
    actions.classList.remove('hidden');
    hideStatus();
  } catch (err) {
    showStatus('Gagal: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Ambil dari ChordTela';
  }
});

let debounceTimer;
kontenInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    previewEl.innerHTML = renderChords(kontenInput.value, 0);
  }, 250);
});

document.getElementById('save-btn').addEventListener('click', async () => {
  const judul = judulInput.value.trim();
  const konten = kontenInput.value.trim();
  if (!judul || !konten) { showStatus('Judul dan konten tidak boleh kosong.', 'error'); return; }

  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  showStatus('Menyimpan...');

  // === CEK DUPLIKAT LAGI SEBELUM INSERT (jaga-jaga) ===
  try {
    const dup = await checkDuplicate(urlInput.value.trim());
    if (dup) {
      showDuplicateStatus(dup, 'Link ini sudah ada di database');
      btn.disabled = false;
      return;
    }
  } catch (err) {
    console.warn('Cek duplikat gagal:', err);
  }

  const { error } = await client.from('songs').insert({
    judul_lengkap: judul,
    konten_chord: konten,
    sumber_url: urlInput.value.trim() || null,
  });

  if (error) {
    showStatus('Gagal simpan: ' + error.message, 'error');
    btn.disabled = false;
    return;
  }

  showStatus('Berhasil disimpan!', 'success');
  setTimeout(() => (window.location.href = '/index.html'), 1000);
});

document.getElementById('back-btn').addEventListener('click', () => {
  step1.classList.remove('hidden');
  step2.classList.add('hidden');
  actions.classList.add('hidden');
  urlInput.value = '';
  hideStatus();
});