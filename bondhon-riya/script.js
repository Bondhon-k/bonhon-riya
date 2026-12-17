/* Bondhon & Riya reception invitation. Dhaka local time is UTC+06:00. */
const CONFIG = {
  eventDate: '2027-01-01T12:00:00+06:00' // Friday, 1 January 2027 at 12:00 PM in Dhaka.
};

const $ = (id) => document.getElementById(id);
const music = $('backgroundMusic');
let currentLanguage = 'en';

function updateCountdown() {
  const remaining = Math.max(0, new Date(CONFIG.eventDate).getTime() - Date.now());
  const units = {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor(remaining % 86400000 / 3600000),
    minutes: Math.floor(remaining % 3600000 / 60000),
    seconds: Math.floor(remaining % 60000 / 1000)
  };
  Object.entries(units).forEach(([id, value]) => { if ($(id)) $(id).textContent = String(value).padStart(2, '0'); });
}

function formatEventDate() {
  const date = new Date(CONFIG.eventDate);
  const locale = currentLanguage === 'bn' ? 'bn-BD' : 'en-GB';
  const dateParts = new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka'
  }).formatToParts(date).reduce((parts, part) => {
    if (part.type !== 'literal') parts[part.type] = part.value;
    return parts;
  }, {});
  const formatted = `${dateParts.weekday}, ${dateParts.day} ${dateParts.month} ${dateParts.year}`;
  document.querySelectorAll('[data-event-date]').forEach((element) => {
    element.textContent = formatted;
  });
  const eventTime = new Intl.DateTimeFormat(currentLanguage === 'bn' ? 'bn-BD' : 'en-GB', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka'
  }).format(date);
  document.querySelectorAll('[data-event-time]').forEach((element) => {
    element.textContent = currentLanguage === 'bn' ? `${eventTime} (বাংলাদেশ সময়)` : `${eventTime} Dhaka time`;
  });
}

function updateMusicLabel() {
  const button = $('musicToggle');
  const label = button.querySelector('[data-en]');
  const playing = !music.paused && !music.ended;
  const text = music.dataset.unavailable === 'true'
    ? (currentLanguage === 'bn' ? 'মূল গানটি নেই' : 'Original track unavailable')
    : playing
      ? (currentLanguage === 'bn' ? 'গান বন্ধ করুন' : 'Pause music')
      : (currentLanguage === 'bn' ? 'গান চালান' : 'Play music');
  label.textContent = text;
  button.disabled = music.dataset.unavailable === 'true';
  button.setAttribute('aria-pressed', String(playing));
  const mute = $('musicMute');
  const muted = music.muted;
  mute.querySelector('[data-en]').textContent = currentLanguage === 'bn'
    ? (muted ? 'শব্দ চালু' : 'নিঃশব্দ')
    : (muted ? 'Unmute' : 'Mute');
  mute.setAttribute('aria-label', currentLanguage === 'bn' ? (muted ? 'শব্দ চালু করুন' : 'গান নিঃশব্দ করুন') : (muted ? 'Unmute music' : 'Mute music'));
  mute.setAttribute('aria-pressed', String(muted));
}

async function attemptMusicPlayback() {
  if (music.dataset.unavailable === 'true' || !music.paused) return;
  try {
    if (!music.currentSrc) music.src = 'assets/audio/music.mp3';
    await music.play();
    $('musicStatus').textContent = '';
  } catch (_) {
    $('musicStatus').textContent = currentLanguage === 'bn'
      ? 'মূল গানটি চালু হয়নি। উপরের গান নিয়ন্ত্রণ থেকে আবার চেষ্টা করুন।'
      : 'Music did not start. Use the music control above to try again.';
  }
}

function setLanguage(language) {
  currentLanguage = language;
  document.documentElement.lang = language;
  document.body.lang = language;
  document.querySelectorAll('[data-en][data-bn]').forEach((element) => {
    if (element.children.length === 0) element.textContent = element.dataset[language];
  });
  $('languageToggle').textContent = language === 'bn' ? 'English' : 'বাংলা';
  $('musicVolume').setAttribute('aria-label', language === 'bn' ? 'গানের শব্দমাত্রা' : 'Music volume');
  formatEventDate();
  updateMusicLabel();
}

$('languageToggle').addEventListener('click', () => setLanguage(currentLanguage === 'en' ? 'bn' : 'en'));

const initialVolume = (() => {
  try {
    const saved = sessionStorage.getItem('bondhonRiyaMusicVolumeV2');
    if (saved === null) return 0.28;
    const volume = Number(saved);
    return Number.isFinite(volume) && volume >= 0 && volume <= 1 ? volume : 0.28;
  } catch (_) { return 0.28; }
})();
music.volume = initialVolume;
$('musicVolume').value = String(initialVolume);
try { music.muted = sessionStorage.getItem('bondhonRiyaMusicMuted') === 'true'; } catch (_) {}
music.addEventListener('play', updateMusicLabel);
music.addEventListener('pause', updateMusicLabel);
music.addEventListener('error', () => {
  music.dataset.unavailable = 'true';
  updateMusicLabel();
  $('musicStatus').textContent = currentLanguage === 'bn'
    ? 'assets/audio/music.mp3 ফাইলে মূল গানটি পাওয়া যায়নি।'
    : 'The original track is missing. Restore it at assets/audio/music.mp3 to enable music.';
});
$('musicToggle').addEventListener('click', async () => {
  if (music.dataset.unavailable === 'true') return;
  try {
    if (music.paused) {
      if (!music.currentSrc) music.src = 'assets/audio/music.mp3';
      await music.play();
      $('musicStatus').textContent = '';
    } else music.pause();
    updateMusicLabel();
  } catch (_) {
    $('musicStatus').textContent = currentLanguage === 'bn'
      ? 'গান চালু করা যায়নি। আবার চেষ্টা করুন।'
      : 'Music could not start. Check that the original track is present, then try again.';
  }
});
music.addEventListener('volumechange', () => {
  try {
    sessionStorage.setItem('bondhonRiyaMusicVolumeV2', String(music.volume));
    sessionStorage.setItem('bondhonRiyaMusicMuted', String(music.muted));
  } catch (_) {}
});
$('musicMute').addEventListener('click', () => { music.muted = !music.muted; updateMusicLabel(); });
$('musicVolume').addEventListener('input', (event) => { music.volume = Number(event.currentTarget.value); });

// Cover is enabled only after this script runs, so a script failure never traps the guest.
const openingScreen = $('openingScreen');
let coverOpened = false;
function openCover() {
  if (!openingScreen || coverOpened) return;
  coverOpened = true;
  openingScreen.classList.add('is-open');
  attemptMusicPlayback();
  try { sessionStorage.setItem('bondhonRiyaInvitationOpened', 'yes'); } catch (_) {}
  window.setTimeout(() => openingScreen.setAttribute('hidden', ''), 1550);
}
if (openingScreen) {
  let alreadyOpened = false;
  try { alreadyOpened = sessionStorage.getItem('bondhonRiyaInvitationOpened') === 'yes'; } catch (_) {}
  if (alreadyOpened) {
    coverOpened = true;
    openingScreen.setAttribute('hidden', '');
  } else {
    openingScreen.removeAttribute('hidden');
    openingScreen.addEventListener('click', openCover, { once: true });
    openingScreen.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openCover(); }
    });
    window.setTimeout(openCover, 6000);
  }
}

updateCountdown();
window.setInterval(updateCountdown, 1000);
formatEventDate();
updateMusicLabel();
attemptMusicPlayback();


