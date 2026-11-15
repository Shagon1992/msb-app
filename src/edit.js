import { client } from './supabase.js';
import { renderChords } from './chord-utils.js';

const urlParams = new URLSearchParams(window.location.search);
const songId = urlParams.get('id');

const statusEl = document.getElementById('status');
const loadingEl = document.getElementById('loading');
const formContainer = document.getElementById('form-container');
const actionsEl = document.getElementById('actions');
const judulInput = document.getElementById('judul-input');
const kontenInput = document.getElementById('konten-input');
const previewEl = document.getElementById('preview');

function showStatus(msg, type = 'info') {
  statusEl.textContent = msg;
  statusEl.className = 'status ' + type;
  statusEl.classList.remove('hidden');
}

async function loadSong() {
  if (!songId) { loadingEl.textContent = 'ID tidak valid.'; return; }
  const { data, error } = await client.from('songs').select('*').eq('id', songId).single();
  if (error || !data) { loadingEl.textContent = 'Gagal memuat.'; console.error(error); return; }
  judulInput.value = data.judul_lengkap;
  kontenInput.value = data.konten_chord;
  previewEl.innerHTML = renderChords(data.konten_chord, 0);
  loadingEl.classList.add('hidden');
  formContainer.classList.remove('hidden');
  actionsEl.classList.remove('hidden');
}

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

  const { error } = await client
    .from('songs')
    .update({ judul_lengkap: judul, konten_chord: konten, updated_at: new Date().toISOString() })
    .eq('id', songId);

  if (error) {
    if (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message)) {
      showStatus('Link ini sudah dipakai lagu lain.', 'error');
    } else {
      showStatus('Gagal: ' + error.message, 'error');
    }
    btn.disabled = false;
    return;
  }

  showStatus('Berhasil diperbarui!', 'success');
  setTimeout(() => (window.location.href = '/detail.html?id=' + songId), 1000);
});

document.getElementById('cancel-btn').addEventListener('click', () => {
  window.location.href = '/detail.html?id=' + songId;
});

loadSong();