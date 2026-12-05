import './app.css'
import { initWorshipTools, openWorshipShortcut, recordReadingVerse, worshipToolsMarkup } from './worship-tools.js'

const API = 'https://api.alquran.cloud/v1'
const STORAGE = {
  bookmarks: 'noor-bookmarks',
  progress: 'noor-progress',
  reciter: 'noor-reciter',
  playbackMode: 'noor-playback-mode',
  translation: 'noor-translation',
  repeat: 'noor-repeat',
  notes: 'noor-ayah-notes',
}
const reciters = [
  { id: 'ar.alafasy', name: 'Mishary Alafasy' },
  { id: 'ar.husary', name: 'Mahmoud Al-Husary' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahman Al-Sudais' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al-Muaiqly' },
]
const translations = [
  { id: 'en.sahih', name: 'Saheeh International' },
  { id: 'en.pickthall', name: 'Pickthall' },
  { id: 'en.yusufali', name: 'Yusuf Ali' },
  { id: 'en.asad', name: 'Muhammad Asad' },
  { id: 'en.itani', name: 'Clear Quran' },
]
const tafsirEditions = [
  { id: 'ar.muyassar', name: 'Tafsir al-Muyassar' },
  { id: 'ar.jalalayn', name: 'Tafsir al-Jalalayn' },
]
const initialProgress = readJSON(STORAGE.progress, { surah: 1, ayah: 1 })
let quranDataPromise
const icons = {
  arrowLeft: '<path d="m15 18-6-6 6-6"/><path d="M20 12H9"/>',
  arrowRight: '<path d="m9 18 6-6-6-6"/><path d="M4 12h11"/>',
  bookmark: '<path d="m6 4 12 0v17l-6-4-6 4z"/>',
  book: '<path d="M12 7v14"/><path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 2 3 3 0 0 0-3-2H5a2 2 0 0 1-2-2Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  headphones: '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><path d="M5 14h2v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Zm14 0h-2v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>',
  x: '<path d="m18 6-12 12M6 6l12 12"/>',
}

const state = {
  page: 'home',
  surahs: [],
  verses: [],
  selectedSurah: Math.min(114, Math.max(1, Number(initialProgress.surah) || 1)),
  activeVerse: Math.max(1, Number(initialProgress.ayah) || 1),
  navView: 'chapters',
  showTranslation: true,
  showTransliteration: true,
  fontSize: 34,
  reciter: localStorage.getItem(STORAGE.reciter) || reciters[0].id,
  translation: translations.some((item) => item.id === localStorage.getItem(STORAGE.translation))
    ? localStorage.getItem(STORAGE.translation)
    : translations[0].id,
  tafsirEdition: 'ar.muyassar',
  tafsirByVerse: {},
  tafsirLoadedFor: '',
  tafsirLoading: false,
  tafsirError: '',
  expandedTafsir: new Set(),
  notes: readJSON(STORAGE.notes, {}),
  openNotes: new Set(),
  searchQuery: '',
  searchResults: [],
  searchStatus: '',
  searchRequestId: 0,
  searchTimer: 0,
  playbackMode: ['verse', 'quran'].includes(localStorage.getItem(STORAGE.playbackMode))
    ? localStorage.getItem(STORAGE.playbackMode)
    : 'surah',
  quranPlaylistActive: false,
  repeatMode: ['verse', '3', '5'].includes(localStorage.getItem(STORAGE.repeat))
    ? localStorage.getItem(STORAGE.repeat)
    : 'off',
  repeatCount: 0,
  surahQuery: '',
  bookmarks: new Set(readJSON(STORAGE.bookmarks, [])),
  loading: false,
  error: '',
  offlineNotice: '',
  mobileNavOpen: false,
  requestId: 0,
  libraryLoading: true,
}

let audio = new Audio()
audio.preload = 'none'

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

async function fetchQuranData(url) {
  const cacheKey = `noor-quran-data:${url}`
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error('The Quran text service is unavailable.')
    const result = await response.json()
    try {
      localStorage.setItem(cacheKey, JSON.stringify(result))
    } catch {}
    return result
  } catch (error) {
    const cached = readJSON(cacheKey, null)
    if (cached) return cached
    throw error
  }
}

function saveProgress(surah, ayah) {
  localStorage.setItem(STORAGE.progress, JSON.stringify({ surah, ayah }))
}

function formatAyahArabic(text, surahNumber, verseNumber) {
  const cleanText = text.replace(/^\uFEFF/, '').trim()
  if (surahNumber === 1 || verseNumber !== 1) return cleanText

  const words = cleanText.split(/\s+/)
  const basmala = ['بسم', 'ٱلله', 'ٱلرحمن', 'ٱلرحيم']
  const normalizedWords = words.slice(0, basmala.length).map((word) =>
    word.normalize('NFD').replace(/\p{M}/gu, ''),
  )
  if (basmala.every((word, index) => normalizedWords[index] === word)) {
    return words.slice(basmala.length).join(' ')
  }
  return cleanText
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
}

function renderShell() {
  document.querySelector('#app').innerHTML = `
    <header class="topbar">
      <a class="brand" href="#" data-action="home" aria-label="Noor Quran Reader home">
        <span class="brand-mark" aria-hidden="true">ن</span>
        <span class="brand-name">noor<span>.</span></span>
      </a>
      <div class="topbar-center"><span class="live-dot"></span> A quiet place to read</div>
      <button class="tools-nav" data-action="tools">Daily tools <span aria-hidden="true">✳</span></button>
      <button class="icon-button menu-toggle" data-action="mobile-nav" aria-label="Open chapter menu">${icon('menu')}</button>
      <a class="topbar-source" href="https://alquran.cloud" target="_blank" rel="noreferrer">Quran text & audio <span aria-hidden="true">↗</span></a>
    </header>

    <div class="workspace">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-heading">
          <span class="eyebrow">YOUR LIBRARY</span>
          <span class="chapter-total" id="chapter-total">114 chapters</span>
        </div>
        <div class="view-switch" role="tablist" aria-label="Library view">
          <button class="view-tab is-active" role="tab" aria-selected="true" data-action="nav-view" data-view="chapters">Chapters</button>
          <button class="view-tab" role="tab" aria-selected="false" data-action="nav-view" data-view="saved">Saved <span class="saved-count" id="saved-count">0</span></button>
        </div>
        <label class="search-box">
          ${icon('search')}
          <input id="chapter-search" type="search" placeholder="Find a chapter" autocomplete="off" aria-label="Find a chapter" />
          <kbd>/</kbd>
        </label>
        <div class="sidebar-content" id="sidebar-content"></div>
        <div class="sidebar-foot"><span class="mini-flower" aria-hidden="true">✳</span> 114 chapters <span class="foot-divider">·</span> 6,236 verses</div>
      </aside>

      <main class="reader-area">
        <div class="reader-column">
          <div class="reader-overline">
            <span class="eyebrow">THE HOLY QURAN</span>
            <div class="chapter-arrows">
              <button class="subtle-button" data-action="previous-surah" aria-label="Previous chapter">${icon('arrowLeft')}</button>
              <button class="subtle-button" data-action="next-surah" aria-label="Next chapter">${icon('arrowRight')}</button>
            </div>
          </div>
          <div id="reader-heading"></div>
          <section class="reader-controls" aria-label="Reading settings">
            <div class="display-options">
              <button class="display-toggle" id="translation-toggle" data-action="toggle-display" data-display="translation" aria-pressed="true">Translation</button>
              <button class="display-toggle" id="transliteration-toggle" data-action="toggle-display" data-display="transliteration" aria-pressed="true">Transliteration</button>
            </div>
            <label class="text-size-control" for="text-size"><span>Aa</span><input id="text-size" type="range" min="28" max="48" value="34" aria-label="Arabic text size" /><span class="large-aa">Aa</span></label>
          </section>
          <section class="reader-study-bar" aria-label="Translation and commentary">
            <label>Translation<select id="translation-select" aria-label="Choose translation">${translations.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join('')}</select></label>
            <label>Tafsir<select id="tafsir-select" aria-label="Choose tafsir">${tafsirEditions.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join('')}</select></label>
          </section>
          <div id="reader-message" aria-live="polite"></div>
          <div id="ayah-list" class="ayah-list" aria-live="polite"></div>
          <div class="reader-credit">Translation: Saheeh International <span>·</span> Transliteration provided for reading support</div>
        </div>
      </main>
    </div>

    <div class="ayah-jump" id="ayah-jump">
      <button class="ayah-jump-trigger" data-action="jump-open" aria-expanded="false">Go to ayah <span aria-hidden="true">↗</span></button>
      <form class="ayah-jump-form" id="ayah-jump-form" hidden>
        <label for="ayah-jump-number">Ayah number</label>
        <div><input id="ayah-jump-number" type="number" min="1" value="1" /><button type="submit" aria-label="Go to ayah">Go</button></div>
      </form>
    </div>

    <footer class="audio-player" aria-label="Audio player">
      <div class="track-info" id="track-info"></div>
      <div class="player-center">
        <div class="transport-controls">
          <button class="player-side-button" data-action="previous-ayah" aria-label="Previous verse">${icon('arrowLeft')}</button>
          <button class="play-button" id="player-play" data-action="toggle-play" aria-label="Play recitation">${icon('play')}</button>
          <button class="player-side-button" data-action="next-ayah" aria-label="Next verse">${icon('arrowRight')}</button>
        </div>
        <div class="timeline-row">
          <span class="time-label" id="current-time">0:00</span>
          <input class="timeline" id="audio-progress" type="range" min="0" max="1000" value="0" aria-label="Audio position" />
          <span class="time-label" id="duration-time">0:00</span>
        </div>
      </div>
      <div class="player-options">
        ${icon('volume')}
        <select id="playback-mode-select" aria-label="Playback mode"><option value="surah">Full surah</option><option value="quran">Full Quran</option><option value="verse">Single verse</option></select>
        <select id="repeat-mode-select" aria-label="Repeat playback"><option value="off">Repeat off</option><option value="verse">Repeat ayah</option><option value="3">3 times</option><option value="5">5 times</option></select>
        <select id="reciter-select" aria-label="Choose reciter">${reciters.map((reciter) => `<option value="${reciter.id}">${escapeHtml(reciter.name)}</option>`).join('')}</select>
        <select id="speed-select" aria-label="Playback speed"><option value="1">1×</option><option value="0.75">0.75×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>
      </div>
    </footer>
    <div class="mobile-scrim" data-action="close-mobile-nav"></div>
  `
  document.querySelector('#reciter-select').value = state.reciter
  document.querySelector('#playback-mode-select').value = state.playbackMode
  document.querySelector('#repeat-mode-select').value = state.repeatMode
  document.querySelector('#translation-select').value = state.translation
  document.querySelector('#tafsir-select').value = state.tafsirEdition
  document.querySelector('#text-size').value = state.fontSize
}

async function fetchSurahs() {
  if (!quranDataPromise) {
    quranDataPromise = fetch(`${import.meta.env.BASE_URL}quran-data.json`)
      .then((response) => {
        if (!response.ok) throw new Error('Offline Quran text could not be loaded.')
        return response.json()
      })
      .then((data) => {
        if (!Array.isArray(data.surahs) || data.surahs.length !== 114) {
          throw new Error('Offline Quran text is incomplete.')
        }
        return data.surahs
      })
      .catch((error) => {
        quranDataPromise = undefined
        throw error
      })
  }
  state.surahs = await quranDataPromise
  document.querySelector('#chapter-total').textContent = `${state.surahs.length} chapters`
}

async function loadSurah(number, focusVerse = 1, autoplay = false) {
  const requestId = ++state.requestId
  state.page = 'reader'
  state.loading = true
  state.error = ''
  state.offlineNotice = ''
  state.selectedSurah = number
  state.expandedTafsir.clear()
  state.tafsirByVerse = {}
  state.tafsirLoadedFor = ''
  state.tafsirError = ''
  state.verses = []
  audio.pause()
  renderSidebar()
  renderReader()
  renderPlayer()

  try {
    await fetchSurahs()
    if (requestId !== state.requestId) return
    const surah = state.surahs.find((entry) => entry.number === number)
    if (!surah) throw new Error('The requested chapter could not be found.')
    state.verses = surah.ayahs.map((ayah) => ({
      number: ayah.numberInSurah,
      globalNumber: ayah.number,
      arabic: formatAyahArabic(ayah.text, number, ayah.numberInSurah),
      translation: '',
      transliteration: '',
      audio: '',
    }))
    state.activeVerse = Math.min(Math.max(Number(focusVerse) || 1, 1), state.verses.length)
    state.loading = false
    saveProgress(number, state.activeVerse)
    recordReadingVerse(state.verses[state.activeVerse - 1]?.globalNumber)
    renderSidebar()
    renderReader()
    renderPlayer()
    closeMobileNav()

    const editions = `quran-uthmani,${state.translation},en.transliteration,${state.reciter}`
    const result = await fetchQuranData(`${API}/surah/${number}/editions/${editions}`)
    if (requestId !== state.requestId) return
    if (result.code !== 200 || result.data?.length < 4 || result.data.some((edition) => !Array.isArray(edition.ayahs))) {
      throw new Error('The requested Quran editions are unavailable right now.')
    }

    const [, translation, transliteration, recitation] = result.data
    state.verses = state.verses.map((verse, index) => ({
      ...verse,
      translation: translation.ayahs[index]?.text || '',
      transliteration: transliteration.ayahs[index]?.text || '',
      audio: recitation.ayahs[index]?.audio || '',
    }))
    state.offlineNotice = ''
    renderReader()
    renderPlayer()
    if (autoplay) playVerse(state.activeVerse)
  } catch (error) {
    if (requestId !== state.requestId) return
    if (autoplay) state.quranPlaylistActive = false
    if (!state.verses.length) {
      state.loading = false
      state.error = error.message || 'Something went wrong while loading this chapter.'
      if (!state.surahs.length) state.page = 'surahs'
    } else {
      state.offlineNotice = navigator.onLine
        ? 'Arabic text is available. Translation, transliteration, and recitation could not be loaded.'
        : 'Reading Arabic text offline. Translation, transliteration, and recitation need an internet connection until cached.'
    }
    renderReader()
  }
}

function renderSidebar() {
  const content = document.querySelector('#sidebar-content')
  const query = document.querySelector('#chapter-search')?.value.trim().toLocaleLowerCase() || ''
  document.querySelectorAll('.view-tab').forEach((tab) => {
    const active = tab.dataset.view === state.navView
    tab.classList.toggle('is-active', active)
    tab.setAttribute('aria-selected', String(active))
  })
  document.querySelector('#saved-count').textContent = state.bookmarks.size

  if (state.navView === 'saved') {
    const savedItems = [...state.bookmarks].sort((a, b) => a - b).map((globalNumber) => {
      const location = locateVerse(globalNumber)
      const verse = location?.surah === state.selectedSurah
        ? state.verses.find((entry) => entry.number === location.ayah)
        : null
      return { ...location, globalNumber, preview: verse?.translation || '' }
    }).filter((item) => item.surah)
    if (!savedItems.length) {
      content.innerHTML = '<div class="empty-library"><span class="empty-mark">✳</span><strong>No saved verses yet</strong><span>Use the bookmark beside any verse to keep it here.</span></div>'
      return
    }
    content.innerHTML = savedItems.map((item) => {
      const surah = state.surahs.find((entry) => entry.number === item.surah)
      return `<button class="saved-item" data-action="open-bookmark" data-surah="${item.surah}" data-ayah="${item.ayah}"><span class="saved-item-icon">${icon('bookmark')}</span><span><strong>${escapeHtml(surah?.englishName || `Chapter ${item.surah}`)} · ${item.ayah}</strong><small>${escapeHtml(item.preview || `Verse ${item.globalNumber}`)}</small></span>${icon('arrowRight', 'saved-arrow')}</button>`
    }).join('')
    return
  }

  const filtered = state.surahs.filter((surah) => `${surah.number} ${surah.englishName} ${surah.englishNameTranslation} ${surah.name}`.toLocaleLowerCase().includes(query))
  content.innerHTML = filtered.length ? filtered.map((surah) => `
    <button class="chapter-item ${surah.number === state.selectedSurah ? 'is-current' : ''}" data-action="select-surah" data-surah="${surah.number}" aria-current="${surah.number === state.selectedSurah ? 'page' : 'false'}">
      <span class="chapter-index">${String(surah.number).padStart(3, '0')}</span>
      <span class="chapter-label"><strong>${escapeHtml(surah.englishName)}</strong><small>${escapeHtml(surah.englishNameTranslation)} · ${surah.numberOfAyahs} verses</small></span>
      <span class="chapter-arabic" lang="ar" dir="rtl">${escapeHtml(surah.name.replace(/^سُورَةُ\s*/, ''))}</span>
    </button>`).join('') : '<p class="no-results">No chapters match that search.</p>'
}

function renderReader() {
  document.body.classList.toggle('reader-open', state.page === 'reader')
  document.body.classList.toggle('tools-open', state.page === 'tools')
  document.body.classList.toggle('surahs-open', state.page === 'surahs')
  document.body.classList.toggle('search-open', state.page === 'search')
  document.querySelector('#ayah-jump-form').hidden = true
  document.querySelector('.ayah-jump-trigger').setAttribute('aria-expanded', 'false')
  if (state.page === 'tools') {
    renderToolsPage()
    return
  }
  if (state.page === 'search') {
    renderSearchPage()
    return
  }
  document.querySelector('.reader-area').classList.remove('is-tools', 'is-search')
  if (state.page === 'surahs') {
    renderSurahDirectory()
    return
  }
  document.querySelector('.reader-overline').hidden = state.page === 'reader'
  document.querySelector('.reader-controls').hidden = false
  document.querySelector('.reader-credit').hidden = state.page === 'reader'
  if (state.page === 'home') {
    renderHome()
    return
  }

  document.querySelector('.reader-area').classList.remove('is-home', 'is-surahs')
  const surah = state.surahs.find((entry) => entry.number === state.selectedSurah)
  const heading = document.querySelector('#reader-heading')
  const list = document.querySelector('#ayah-list')
  const message = document.querySelector('#reader-message')
  if (!surah) return

  heading.innerHTML = `
    <div class="surah-heading">
      <button class="back-button reader-back-button" data-action="back-surahs" aria-label="Back to surah list">${icon('arrowLeft')}</button>
      <div class="surah-heading-copy"><span class="surah-number">CHAPTER ${String(surah.number).padStart(3, '0')}</span><h1>${escapeHtml(surah.englishName)}</h1><p>${escapeHtml(surah.englishNameTranslation)} <span>·</span> ${surah.revelationType} <span>·</span> ${surah.numberOfAyahs} verses</p></div>
      <div class="surah-name-arabic" lang="ar" dir="rtl">${escapeHtml(surah.name)}</div>
    </div>`

  if (state.loading) {
    message.innerHTML = '<div class="reader-state"><span class="loader"></span><span>Opening the chapter…</span></div>'
    list.innerHTML = ''
    return
  }
  if (state.error) {
    message.innerHTML = `<div class="reader-state error-state"><span>${escapeHtml(state.error)}</span><button class="retry-button" data-action="retry">Try again</button></div>`
    list.innerHTML = ''
    return
  }
  message.innerHTML = state.offlineNotice
    ? `<div class="reader-state offline-notice">${escapeHtml(state.offlineNotice)}</div>`
    : ''
  const bismillah = surah.number !== 1 && surah.number !== 9
    ? '<div class="bismillah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>'
    : ''
  list.innerHTML = `${bismillah}${state.verses.map((verse) => {
    const bookmarked = state.bookmarks.has(verse.globalNumber)
    const active = verse.number === state.activeVerse
    return `<article class="ayah ${active ? 'is-playing' : ''}" id="ayah-${verse.number}" data-global-number="${verse.globalNumber}">
      <div class="ayah-topline"><span class="ayah-number">${String(verse.number).padStart(3, '0')} <span> / ${String(surah.numberOfAyahs).padStart(3, '0')}</span></span><div class="ayah-actions"><button class="ayah-action ${active ? 'is-active' : ''}" data-action="play-ayah" data-ayah="${verse.number}" aria-label="Play verse ${verse.number}">${icon(active && !audio.paused ? 'pause' : 'play')}</button><button class="ayah-action ${bookmarked ? 'is-saved' : ''}" data-action="bookmark" data-global-number="${verse.globalNumber}" aria-label="${bookmarked ? 'Remove bookmark' : 'Bookmark'} verse ${verse.number}" aria-pressed="${bookmarked}">${icon('bookmark')}</button></div></div>
      <p class="ayah-arabic" lang="ar" dir="rtl">${escapeHtml(verse.arabic)}</p>
      ${state.showTransliteration ? `<p class="ayah-transliteration" lang="en">${escapeHtml(verse.transliteration)}</p>` : ''}
      ${state.showTranslation ? `<p class="ayah-translation" lang="en">${escapeHtml(verse.translation)}</p>` : ''}
      <div class="ayah-study-actions"><button class="ayah-study-action" data-action="toggle-tafsir" data-ayah="${verse.number}" aria-expanded="${state.expandedTafsir.has(verse.number)}">${state.expandedTafsir.has(verse.number) ? 'Hide tafsir' : 'Tafsir'}</button><button class="ayah-study-action ${state.notes[verse.globalNumber] ? 'has-note' : ''}" data-action="toggle-note" data-global-number="${verse.globalNumber}" aria-expanded="${state.openNotes.has(verse.globalNumber)}">${state.notes[verse.globalNumber] ? 'Edit note' : 'Add note'}</button></div>
      ${state.expandedTafsir.has(verse.number) ? `<div class="tafsir-panel" lang="ar" dir="rtl">${state.tafsirLoading ? 'Loading tafsir…' : state.tafsirError ? escapeHtml(state.tafsirError) : escapeHtml(state.tafsirByVerse[verse.number] || 'Commentary is unavailable for this ayah.')}</div>` : ''}
      ${state.openNotes.has(verse.globalNumber) ? `<form class="ayah-note-form" data-note-form="${verse.globalNumber}"><label for="note-${verse.globalNumber}">Private study note</label><textarea id="note-${verse.globalNumber}" maxlength="1000" placeholder="Write a note for yourself…">${escapeHtml(state.notes[verse.globalNumber] || '')}</textarea><div><button type="button" class="ayah-study-action" data-action="toggle-note" data-global-number="${verse.globalNumber}">Cancel</button><button type="submit" class="note-save-button">Save note</button></div></form>` : ''}
    </article>`
  }).join('')}`
  list.style.setProperty('--arabic-size', `${state.fontSize}px`)
  document.querySelectorAll('.display-toggle').forEach((button) => {
    const isVisible = button.dataset.display === 'translation' ? state.showTranslation : state.showTransliteration
    button.classList.toggle('is-on', isVisible)
    button.setAttribute('aria-pressed', String(isVisible))
  })
}

function renderHome() {
  const area = document.querySelector('.reader-area')
  const heading = document.querySelector('#reader-heading')
  const list = document.querySelector('#ayah-list')
  const message = document.querySelector('#reader-message')
  area.classList.remove('is-tools', 'is-surahs', 'is-search')
  area.classList.add('is-home')
  const progress = readJSON(STORAGE.progress, { surah: 1, ayah: 1 })
  const resumeSurah = state.surahs.find((entry) => entry.number === Number(progress.surah))
  const homeSurah = resumeSurah || state.surahs.find((entry) => entry.number === 1)
  const resumeAyah = Math.max(1, Number(progress.ayah) || 1)
  heading.innerHTML = `
    <section class="home-greeting">
      <div class="home-greeting-brand"><span class="home-book-mark">${icon('book')}</span><span><small>WELCOME BACK</small><strong>myQuran</strong></span></div>
      <span class="home-date"><span>${new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span><small id="network-status">${navigator.onLine ? 'Online' : 'Offline · Quran text ready'}</small></span>
    </section>
    <div class="home-welcome"><span class="welcome-calligraphy" lang="ar" dir="rtl">اقرأ</span><span class="welcome-caption">A LITTLE CLOSER, EVERY DAY</span></div>
    <button class="home-last-read" data-action="resume-reading" data-surah="${homeSurah?.number || 1}" data-ayah="${resumeAyah}">
      <span class="last-read-copy"><small>LAST READ</small><strong>${escapeHtml(homeSurah?.englishName || 'Al-Fatihah')}</strong><span>${escapeHtml(homeSurah?.englishNameTranslation || 'The Opening')} · Verse ${resumeAyah}</span></span>
      <span class="last-read-arrow">${icon('arrowRight')}</span>
      <span class="last-read-decoration" aria-hidden="true">۞</span>
    </button>`
  message.innerHTML = ''
  list.innerHTML = `
    <section class="home-feature-section">
      <div class="home-section-heading"><span>YOUR DAILY PRACTICE</span><small>10 ways to begin</small></div>
      <div class="home-feature-grid">
        <button class="home-feature-tile tile-quran" data-action="browse-surahs"><span class="feature-symbol">${icon('book')}</span><strong>Read Quran</strong><small>114 surahs</small></button>
        <button class="home-feature-tile tile-search" data-action="search-quran"><span class="feature-symbol">${icon('search')}</span><strong>Quran search</strong><small>Find an ayah</small></button>
        <button class="home-feature-tile tile-calendar" data-action="tools" data-tools-target="calendar"><span class="feature-symbol">☾</span><strong>Hijri calendar</strong><small>Islamic dates</small></button>
        <button class="home-feature-tile tile-plan" data-action="tools" data-tools-target="plan"><span class="feature-symbol">◷</span><strong>Reading plan</strong><small>Build a daily habit</small></button>
        <button class="home-feature-tile tile-names" data-action="tools" data-tools-target="names"><span class="feature-symbol">﷽</span><strong>99 Names</strong><small>Asma ul Husna</small></button>
        <button class="home-feature-tile tile-prayer" data-action="tools" data-tools-target="prayer"><span class="feature-symbol">◷</span><strong>Prayer times</strong><small>Daily schedule</small></button>
        <button class="home-feature-tile tile-qibla" data-action="tools" data-tools-target="qibla"><span class="feature-symbol">⌖</span><strong>Qibla compass</strong><small>Find direction</small></button>
        <button class="home-feature-tile tile-daily" data-action="tools" data-tools-target="daily"><span class="feature-symbol">۞</span><strong>Ayah of the day</strong><small>A moment to reflect</small></button>
        <button class="home-feature-tile tile-adhan" data-action="tools" data-tools-target="adhan"><span class="feature-symbol">♫</span><strong>Adhan alert</strong><small>Prayer reminder</small></button>
        <button class="home-feature-tile tile-tasbeeh" data-action="tools" data-tools-target="tasbeeh"><span class="feature-symbol">◉</span><strong>Tasbeeh</strong><small>Keep your count</small></button>
      </div>
    </section>`
  initWorshipTools((surah, ayah) => loadSurah(surah, ayah))
  updateNetworkStatus()
}

function renderSurahDirectory() {
  const area = document.querySelector('.reader-area')
  const heading = document.querySelector('#reader-heading')
  const message = document.querySelector('#reader-message')
  const list = document.querySelector('#ayah-list')
  area.classList.remove('is-home', 'is-tools', 'is-search')
  area.classList.add('is-surahs')
  document.querySelector('.reader-overline').hidden = true
  document.querySelector('.reader-controls').hidden = true
  document.querySelector('.reader-credit').hidden = true
  const query = state.surahQuery.trim().toLocaleLowerCase()
  const surahs = state.surahs.filter((surah) => `${surah.number} ${surah.englishName} ${surah.englishNameTranslation} ${surah.name}`.toLocaleLowerCase().includes(query))
  heading.innerHTML = `
    <section class="surah-browser-heading">
      <button class="back-button" data-action="home" aria-label="Back to home">${icon('arrowLeft')}</button>
      <div><small>MY QURAN</small><strong>Read Quran</strong></div>
      <span class="browser-count">${state.surahs.length || 114} surahs</span>
    </section>
    <label class="surah-search">${icon('search')}<input id="surah-search" type="search" value="${escapeHtml(state.surahQuery)}" placeholder="Search surahs" autocomplete="off" aria-label="Search surahs" /></label>
    <div class="surah-list-heading"><h1>Surah</h1><span>سورة</span></div>`
  message.innerHTML = state.libraryLoading
    ? '<div class="reader-state"><span class="loader"></span><span>Loading surahs…</span></div>'
    : state.error && !state.surahs.length
      ? `<div class="reader-state error-state"><span>${escapeHtml(state.error)}</span><button class="retry-button" data-action="retry-all">Try again</button></div>`
      : ''
  list.innerHTML = state.libraryLoading || (state.error && !state.surahs.length) ? '' : surahs.length ? `<div class="surah-directory-list">${surahs.map((surah) => `
    <button class="surah-directory-row" data-action="select-surah" data-surah="${surah.number}">
      <span class="directory-index"><span>${String(surah.number).padStart(2, '0')}</span></span>
      <span class="directory-copy"><strong>${escapeHtml(surah.englishName)}</strong><small>${escapeHtml(surah.englishNameTranslation)} · ${surah.numberOfAyahs} verses</small></span>
      <span class="directory-arabic" lang="ar" dir="rtl">${escapeHtml(surah.name.replace(/^سُورَةُ\s*/, ''))}</span>
    </button>`).join('')}</div>` : '<p class="directory-empty">No surahs match that search.</p>'
}

function renderSearchPage() {
  const area = document.querySelector('.reader-area')
  area.classList.remove('is-home', 'is-tools', 'is-surahs')
  area.classList.add('is-search')
  document.querySelector('.reader-overline').hidden = true
  document.querySelector('.reader-controls').hidden = true
  document.querySelector('.reader-credit').hidden = true
  document.querySelector('#reader-heading').innerHTML = `
    <section class="surah-browser-heading">
      <button class="back-button" data-action="home" aria-label="Back to home">${icon('arrowLeft')}</button>
      <div><small>MY QURAN</small><strong>Search the Quran</strong></div>
      <span class="browser-count">${escapeHtml(translations.find((item) => item.id === state.translation)?.name || 'Translation')}</span>
    </section>
    <form class="quran-search-form" id="quran-search-form">
      <label class="surah-search">${icon('search')}<input id="quran-search-input" type="search" value="${escapeHtml(state.searchQuery)}" placeholder="Search a word or phrase" autocomplete="off" aria-label="Search the Quran" /></label>
      <button type="submit" class="quran-search-submit">Search</button>
    </form>`
  document.querySelector('#reader-message').textContent = state.searchStatus
  document.querySelector('#ayah-list').innerHTML = state.searchResults.length
    ? `<div class="quran-search-results">${state.searchResults.map((match) => `
      <button class="quran-search-result" data-action="search-result" data-surah="${match.surah.number}" data-ayah="${match.numberInSurah}">
        <span class="search-result-reference"><strong>${escapeHtml(match.surah.englishName)}</strong><small>Ayah ${match.numberInSurah} · ${escapeHtml(match.surah.englishNameTranslation)}</small></span>
        <span class="search-result-text">${escapeHtml(match.text)}</span>
      </button>`).join('')}</div>`
    : ''
  document.querySelector('#quran-search-input')?.focus({ preventScroll: true })
}

function renderToolsPage() {
  const area = document.querySelector('.reader-area')
  area.classList.remove('is-home', 'is-surahs', 'is-search')
  area.classList.add('is-tools')
  document.querySelector('#reader-heading').innerHTML = ''
  document.querySelector('#reader-message').innerHTML = ''
  document.querySelector('#ayah-list').innerHTML = worshipToolsMarkup()
  document.querySelector('.reader-overline').hidden = true
  document.querySelector('.reader-controls').hidden = true
  document.querySelector('.reader-credit').hidden = true
  initWorshipTools((surah, ayah) => loadSurah(surah, ayah))
}

function renderPlayer() {
  const surah = state.surahs.find((entry) => entry.number === state.selectedSurah)
  const verse = state.verses.find((entry) => entry.number === state.activeVerse)
  document.querySelector('#track-info').innerHTML = `<span class="track-icon">${icon('headphones')}</span><span class="track-copy"><strong>${escapeHtml(surah?.englishName || 'Quran recitation')}</strong><small>${verse ? `Verse ${verse.number} · ${escapeHtml(reciters.find((item) => item.id === state.reciter)?.name || 'Recitation')}` : state.page === 'home' ? 'Choose a surah to begin' : 'Choose a verse to begin'}</small></span>`
  document.querySelector('#player-play').innerHTML = icon(audio.paused ? 'play' : 'pause')
  document.querySelector('#player-play').setAttribute('aria-label', audio.paused ? 'Play recitation' : 'Pause recitation')
  document.querySelector('#audio-progress').value = audio.duration ? Math.round((audio.currentTime / audio.duration) * 1000) : 0
  document.querySelector('#current-time').textContent = formatTime(audio.currentTime)
  document.querySelector('#duration-time').textContent = formatTime(audio.duration)
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    const reciter = reciters.find((item) => item.id === state.reciter)?.name || 'Quran recitation'
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${surah?.englishName || 'Quran'}${verse ? ` · Verse ${verse.number}` : ''}`,
      artist: reciter,
      album: 'Noor Quran Reader',
    })
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00'
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function updateActiveVerse(verseNumber, scroll = true) {
  state.activeVerse = verseNumber
  saveProgress(state.selectedSurah, verseNumber)
  recordReadingVerse(state.verses.find((verse) => verse.number === verseNumber)?.globalNumber)
  document.querySelectorAll('.ayah').forEach((ayah) => {
    const current = Number(ayah.id.replace('ayah-', '')) === verseNumber
    ayah.classList.toggle('is-playing', current)
    const playButton = ayah.querySelector('[data-action="play-ayah"]')
    if (playButton) {
      playButton.classList.toggle('is-active', current)
      playButton.innerHTML = icon(current && !audio.paused ? 'pause' : 'play')
    }
  })
  renderPlayer()
  if (scroll) document.querySelector(`#ayah-${verseNumber}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function playVerse(verseNumber = state.activeVerse) {
  const verse = state.verses.find((entry) => entry.number === verseNumber)
  if (!verse) return
  if (!verse.audio) {
    state.offlineNotice = 'Recitation needs an internet connection until it has been cached.'
    renderReader()
    return
  }
  state.repeatCount = 0
  if (state.playbackMode === 'quran') state.quranPlaylistActive = true
  if (state.activeVerse !== verseNumber) updateActiveVerse(verseNumber, false)
  audio.src = verse.audio
  try {
    await audio.play()
  } catch {
    document.querySelector('#reader-message').innerHTML = '<div class="reader-state error-state">Audio could not start. Try again or check your device volume.</div>'
  }
  renderPlayer()
  renderReader()
  document.querySelector(`#ayah-${verseNumber}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function startPlayback() {
  if (state.playbackMode === 'quran' && !state.quranPlaylistActive) {
    state.quranPlaylistActive = true
    loadSurah(1, 1, true)
    return
  }
  playVerse(state.activeVerse)
}

async function loadTafsir() {
  const cacheKey = `${state.selectedSurah}:${state.tafsirEdition}`
  if (state.tafsirLoadedFor === cacheKey || state.tafsirLoading) return
  state.tafsirLoading = true
  state.tafsirError = ''
  renderReader()
  try {
    const result = await fetchQuranData(`${API}/surah/${state.selectedSurah}/${state.tafsirEdition}`)
    if (result.code !== 200 || !Array.isArray(result.data?.ayahs)) throw new Error('This tafsir edition is unavailable.')
    if (cacheKey !== `${state.selectedSurah}:${state.tafsirEdition}`) return
    state.tafsirByVerse = Object.fromEntries(result.data.ayahs.map((ayah) => [ayah.numberInSurah, ayah.text]))
    state.tafsirLoadedFor = cacheKey
  } catch (error) {
    if (cacheKey === `${state.selectedSurah}:${state.tafsirEdition}`) {
      state.tafsirError = error.message || 'Tafsir could not be loaded.'
    }
  } finally {
    state.tafsirLoading = false
    renderReader()
    if (state.expandedTafsir.size && !state.tafsirLoadedFor && !state.tafsirError && cacheKey !== `${state.selectedSurah}:${state.tafsirEdition}`) {
      loadTafsir()
    }
  }
}

async function runQuranSearch() {
  const query = state.searchQuery.trim()
  const requestId = ++state.searchRequestId
  window.clearTimeout(state.searchTimer)
  if (query.length < 2) {
    state.searchResults = []
    state.searchStatus = query ? 'Enter at least two characters to search.' : ''
    renderSearchPage()
    return
  }
  state.searchStatus = 'Searching the Quran…'
  renderSearchPage()
  try {
    const result = await fetchQuranData(`${API}/search/${encodeURIComponent(query)}/all/${state.translation}`)
    if (requestId !== state.searchRequestId) return
    if (result.code !== 200 || !Array.isArray(result.data?.matches)) throw new Error('Search returned an unexpected response.')
    state.searchResults = result.data.matches
    state.searchStatus = state.searchResults.length
      ? `${result.data.count} matching verses`
      : 'No verses found. Try another word or phrase.'
  } catch (error) {
    if (requestId !== state.searchRequestId) return
    state.searchResults = []
    state.searchStatus = error.message || 'Search is unavailable right now.'
  }
  if (state.page === 'search') renderSearchPage()
}

function toggleBookmark(globalNumber) {
  if (state.bookmarks.has(globalNumber)) state.bookmarks.delete(globalNumber)
  else state.bookmarks.add(globalNumber)
  localStorage.setItem(STORAGE.bookmarks, JSON.stringify([...state.bookmarks]))
  renderSidebar()
  renderReader()
}

function closeMobileNav() {
  state.mobileNavOpen = false
  document.body.classList.remove('nav-open')
}

function moveSurah(offset) {
  const next = Math.min(114, Math.max(1, state.selectedSurah + offset))
  if (next !== state.selectedSurah) loadSurah(next)
}

function locateVerse(globalNumber) {
  let verseNumber = globalNumber
  for (const surah of state.surahs) {
    if (verseNumber <= surah.numberOfAyahs) return { surah: surah.number, ayah: verseNumber }
    verseNumber -= surah.numberOfAyahs
  }
  return null
}

function updateNetworkStatus() {
  const status = document.querySelector('#network-status')
  if (!status) return
  const online = navigator.onLine
  status.textContent = online ? 'Online' : 'Offline · Quran text ready'
  status.classList.toggle('is-offline', !online)
}

renderShell()

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  const action = button.dataset.action
  if (action === 'home') {
    event.preventDefault()
    state.page = 'home'
    state.navView = 'chapters'
    document.querySelector('#chapter-search').value = ''
    closeMobileNav()
    renderSidebar()
    renderReader()
    renderPlayer()
  }
  if (action === 'tools') {
    state.page = 'tools'
    closeMobileNav()
    renderReader()
    renderPlayer()
    openWorshipShortcut(button.dataset.toolsTarget)
  }
  if (action === 'browse-surahs') {
    state.page = 'surahs'
    state.surahQuery = ''
    closeMobileNav()
    renderReader()
    renderPlayer()
  }
  if (action === 'search-quran') {
    state.page = 'search'
    state.searchQuery = ''
    state.searchResults = []
    state.searchStatus = ''
    closeMobileNav()
    renderReader()
    renderPlayer()
  }
  if (action === 'search-result') loadSurah(Number(button.dataset.surah), Number(button.dataset.ayah))
  if (action === 'back-surahs') {
    state.page = 'surahs'
    renderReader()
    renderPlayer()
  }
  if (action === 'resume-reading') loadSurah(Number(button.dataset.surah), Number(button.dataset.ayah))
  if (action === 'select-surah') loadSurah(Number(button.dataset.surah))
  if (action === 'open-bookmark') {
    const location = button.dataset.surah
      ? { surah: Number(button.dataset.surah), ayah: Number(button.dataset.ayah) }
      : locateVerse(Number(button.dataset.globalNumber))
    if (location) loadSurah(location.surah, location.ayah)
  }
  if (action === 'nav-view') {
    state.navView = button.dataset.view
    renderSidebar()
  }
  if (action === 'play-ayah') playVerse(Number(button.dataset.ayah))
  if (action === 'bookmark') toggleBookmark(Number(button.dataset.globalNumber))
  if (action === 'toggle-tafsir') {
    const verseNumber = Number(button.dataset.ayah)
    if (state.expandedTafsir.has(verseNumber)) state.expandedTafsir.delete(verseNumber)
    else {
      state.expandedTafsir.add(verseNumber)
      loadTafsir()
    }
    renderReader()
  }
  if (action === 'toggle-note') {
    const globalNumber = Number(button.dataset.globalNumber)
    if (state.openNotes.has(globalNumber)) state.openNotes.delete(globalNumber)
    else state.openNotes.add(globalNumber)
    renderReader()
    if (state.openNotes.has(globalNumber)) document.querySelector(`#note-${globalNumber}`)?.focus()
  }
  if (action === 'toggle-display') {
    if (button.dataset.display === 'translation') state.showTranslation = !state.showTranslation
    else state.showTransliteration = !state.showTransliteration
    renderReader()
  }
  if (action === 'previous-surah') moveSurah(-1)
  if (action === 'next-surah') moveSurah(1)
  if (action === 'retry') loadSurah(state.selectedSurah, state.activeVerse)
  if (action === 'mobile-nav') {
    state.mobileNavOpen = !state.mobileNavOpen
    document.body.classList.toggle('nav-open', state.mobileNavOpen)
  }
  if (action === 'close-mobile-nav') closeMobileNav()
  if (action === 'toggle-play') {
    if (audio.paused) startPlayback()
    else audio.pause()
  }
  if (action === 'previous-ayah') playVerse(Math.max(1, state.activeVerse - 1))
  if (action === 'next-ayah') playVerse(Math.min(state.verses.length, state.activeVerse + 1))
  if (action === 'jump-open') {
    const form = document.querySelector('#ayah-jump-form')
    form.hidden = !form.hidden
    button.setAttribute('aria-expanded', String(!form.hidden))
    if (!form.hidden) {
      const input = document.querySelector('#ayah-jump-number')
      input.max = state.verses.length || 1
      input.value = state.activeVerse
      input.focus()
    }
  }
})

document.querySelector('#ayah-jump-form').addEventListener('submit', (event) => {
  event.preventDefault()
  const verseNumber = Number(document.querySelector('#ayah-jump-number').value)
  if (!Number.isInteger(verseNumber) || verseNumber < 1 || verseNumber > state.verses.length) return
  updateActiveVerse(verseNumber)
  document.querySelector('#ayah-jump-form').hidden = true
  document.querySelector('.ayah-jump-trigger').setAttribute('aria-expanded', 'false')
})
document.addEventListener('submit', (event) => {
  if (event.target.id === 'quran-search-form') {
    event.preventDefault()
    state.searchQuery = document.querySelector('#quran-search-input').value
    runQuranSearch()
  }
  if (!event.target.matches('[data-note-form]')) return
  event.preventDefault()
  const globalNumber = Number(event.target.dataset.noteForm)
  const note = event.target.querySelector('textarea').value.trim()
  if (note) state.notes[globalNumber] = note
  else delete state.notes[globalNumber]
  localStorage.setItem(STORAGE.notes, JSON.stringify(state.notes))
  state.openNotes.delete(globalNumber)
  renderReader()
})

document.querySelector('#chapter-search').addEventListener('input', () => {
  renderSidebar()
  if (state.page === 'home') renderHome()
})
document.addEventListener('input', (event) => {
  if (event.target.id === 'surah-search') {
    state.surahQuery = event.target.value
    const position = event.target.selectionStart
    renderSurahDirectory()
    const search = document.querySelector('#surah-search')
    search.focus()
    search.setSelectionRange(position, position)
  }
  if (event.target.id === 'quran-search-input') {
    state.searchQuery = event.target.value
    window.clearTimeout(state.searchTimer)
    state.searchTimer = window.setTimeout(runQuranSearch, 350)
  }
})
document.querySelector('#text-size').addEventListener('input', (event) => {
  state.fontSize = Number(event.target.value)
  document.querySelector('#ayah-list').style.setProperty('--arabic-size', `${state.fontSize}px`)
})
document.querySelector('#translation-select').addEventListener('change', (event) => {
  state.translation = event.target.value
  localStorage.setItem(STORAGE.translation, state.translation)
  if (state.page === 'search') runQuranSearch()
  else loadSurah(state.selectedSurah, state.activeVerse)
})
document.querySelector('#tafsir-select').addEventListener('change', (event) => {
  state.tafsirEdition = event.target.value
  state.tafsirByVerse = {}
  state.tafsirLoadedFor = ''
  state.tafsirError = ''
  if (state.expandedTafsir.size) loadTafsir()
  else renderReader()
})
document.querySelector('#reciter-select').addEventListener('change', (event) => {
  state.reciter = event.target.value
  localStorage.setItem(STORAGE.reciter, state.reciter)
  loadSurah(state.selectedSurah, state.activeVerse)
})
document.querySelector('#speed-select').addEventListener('change', (event) => {
  audio.playbackRate = Number(event.target.value)
})
document.querySelector('#playback-mode-select').addEventListener('change', (event) => {
  const nextMode = ['verse', 'quran'].includes(event.target.value) ? event.target.value : 'surah'
  if (state.playbackMode !== nextMode) {
    if (nextMode === 'quran') audio.pause()
    state.quranPlaylistActive = false
    state.playbackMode = nextMode
  }
  localStorage.setItem(STORAGE.playbackMode, state.playbackMode)
})
document.querySelector('#repeat-mode-select').addEventListener('change', (event) => {
  state.repeatMode = ['verse', '3', '5'].includes(event.target.value) ? event.target.value : 'off'
  state.repeatCount = 0
  localStorage.setItem(STORAGE.repeat, state.repeatMode)
})
document.querySelector('#audio-progress').addEventListener('input', (event) => {
  if (Number.isFinite(audio.duration)) audio.currentTime = (Number(event.target.value) / 1000) * audio.duration
})
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    event.preventDefault()
    document.querySelector('#chapter-search').focus()
  }
  if (event.key === 'Escape') closeMobileNav()
})

audio.addEventListener('play', () => {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'
  renderPlayer()
  renderReader()
})
audio.addEventListener('pause', () => {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
  renderPlayer()
  renderReader()
})
audio.addEventListener('timeupdate', () => {
  const progress = document.querySelector('#audio-progress')
  if (progress && !progress.matches(':active')) progress.value = audio.duration ? Math.round((audio.currentTime / audio.duration) * 1000) : 0
  const currentTime = document.querySelector('#current-time')
  if (currentTime) currentTime.textContent = formatTime(audio.currentTime)
  const durationTime = document.querySelector('#duration-time')
  if (durationTime) durationTime.textContent = formatTime(audio.duration)
})
audio.addEventListener('ended', () => {
  const repeatLimit = state.repeatMode === 'verse' ? Infinity : Number(state.repeatMode) - 1
  if (state.repeatMode !== 'off' && state.repeatCount < repeatLimit) {
    state.repeatCount += 1
    audio.currentTime = 0
    audio.play().catch(() => {
      document.querySelector('#reader-message').innerHTML = '<div class="reader-state error-state">Audio could not continue. Press play to resume.</div>'
    })
    return
  }
  state.repeatCount = 0
  if (state.playbackMode === 'quran' && state.activeVerse >= state.verses.length && state.selectedSurah < 114) {
    loadSurah(state.selectedSurah + 1, 1, true)
  } else if (['surah', 'quran'].includes(state.playbackMode) && state.activeVerse < state.verses.length) {
    playVerse(state.activeVerse + 1)
  }
  else {
    if (state.playbackMode === 'quran') state.quranPlaylistActive = false
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none'
    updateActiveVerse(state.activeVerse, false)
    renderReader()
    renderPlayer()
  }
})
audio.addEventListener('error', () => {
  document.querySelector('#reader-message').innerHTML = '<div class="reader-state error-state">This recitation could not be played. Choose another reciter or try again.</div>'
})

if ('mediaSession' in navigator) {
  const mediaActions = {
    play: startPlayback,
    pause: () => audio.pause(),
    previoustrack: () => playVerse(Math.max(1, state.activeVerse - 1)),
    nexttrack: () => playVerse(Math.min(state.verses.length, state.activeVerse + 1)),
    seekto: (details) => {
      if (Number.isFinite(details.seekTime)) audio.currentTime = details.seekTime
    },
  }
  for (const [action, handler] of Object.entries(mediaActions)) {
    try {
      navigator.mediaSession.setActionHandler(action, handler)
    } catch {}
  }
}

renderPlayer()
renderReader()
window.addEventListener('online', updateNetworkStatus)
window.addEventListener('offline', updateNetworkStatus)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error) => console.error('Offline support could not be enabled.', error))
  })
}
fetchSurahs().then(() => {
  state.libraryLoading = false
  state.error = ''
  renderSidebar()
  renderReader()
}).catch((error) => {
  state.libraryLoading = false
  state.error = error.message
  renderReader()
})

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry-all"]')) {
    state.libraryLoading = true
    state.error = ''
    renderReader()
    document.querySelector('#reader-message').innerHTML = '<div class="reader-state"><span class="loader"></span><span>Connecting…</span></div>'
    fetchSurahs().then(() => {
      state.libraryLoading = false
      state.error = ''
      renderSidebar()
      renderReader()
    }).catch((error) => {
      state.libraryLoading = false
      state.error = error.message
      renderReader()
    })
  }
})
