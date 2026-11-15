import { client } from './supabase.js';
import { escapeHtml } from './chord-utils.js';

const listEl = document.getElementById('song-list');
const infoText = document.getElementById('info-text');
const searchInput = document.getElementById('search-input');
let allSongs = [];

async function loadSongs() {
  const { data, error } = await client
    .from('songs')
    .select('id, judul_lengkap, konten_chord, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    infoText.textContent = 'Gagal memuat data.';
    console.error(error);
    return;
  }
  allSongs = data || [];
  renderSongs(allSongs);
}

function renderSongs(songs) {
  if (songs.length === 0) {
    listEl.innerHTML = '<div class="empty">Tidak ada lagu yang ditemukan.</div>';
    infoText.textContent = '0 lagu ditemukan';
    return;
  }
  infoText.textContent = `Menampilkan ${songs.length} lagu`;
  listEl.innerHTML = songs
    .map(
      (song) => `
      <a href="/detail.html?id=${song.id}" class="song-card">
        <div class="song-info"><h3>${escapeHtml(song.judul_lengkap)}</h3></div>
        <span class="song-arrow">➔</span>
      </a>`
    )
    .join('');
}

searchInput.addEventListener('input', (e) => {
  const keyword = e.target.value.toLowerCase().trim();
  if (!keyword) return renderSongs(allSongs);
  const filtered = allSongs.filter(
    (song) =>
      song.judul_lengkap.toLowerCase().includes(keyword) ||
      song.konten_chord.toLowerCase().includes(keyword)
  );
  renderSongs(filtered);
});

// === PWA Install ===
const modal = document.getElementById('install-modal');
const btnDoInstall = document.getElementById('btn-do-install');
const btnClose = document.getElementById('btn-close-modal');
const btnCloseIos = document.getElementById('btn-close-ios');
let deferredPrompt;

const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

function resetModal() {
  document.getElementById('install-text-android').style.display = 'block';
  document.getElementById('actions-android').style.display = 'flex';
  document.getElementById('install-text-ios').style.display = 'none';
  document.getElementById('actions-ios').style.display = 'none';
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (!isStandalone && localStorage.getItem('msb_install_dismissed') !== 'true') {
    resetModal();
    setTimeout(() => modal.classList.add('show'), 1500);
  }
});

if (isIos && !isStandalone && localStorage.getItem('msb_install_dismissed') !== 'true') {
  setTimeout(() => {
    document.getElementById('install-text-android').style.display = 'none';
    document.getElementById('actions-android').style.display = 'none';
    document.getElementById('install-text-ios').style.display = 'block';
    document.getElementById('actions-ios').style.display = 'flex';
    modal.classList.add('show');
  }, 1500);
}

btnDoInstall.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  modal.classList.remove('show');
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
});

btnClose.addEventListener('click', () => {
  modal.classList.remove('show');
  localStorage.setItem('msb_install_dismissed', 'true');
});
btnCloseIos.addEventListener('click', () => {
  modal.classList.remove('show');
  localStorage.setItem('msb_install_dismissed', 'true');
});

// === Back press (Android) ===
let backPressCount = 0;
let backPressTimer;
history.pushState(null, null, location.href);
window.onpopstate = function () {
  history.pushState(null, null, location.href);
  backPressCount++;
  if (backPressCount === 2) {
    clearTimeout(backPressTimer);
    backPressCount = 0;
    if (confirm('Apakah Anda yakin ingin keluar dari aplikasi MSB?')) {
      window.location.href = 'about:blank';
    }
  } else {
    backPressTimer = setTimeout(() => (backPressCount = 0), 2000);
  }
};

// === Service Worker ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(() => console.log('SW Registered'))
      .catch((err) => console.error('SW Error:', err));
  });
}

loadSongs();