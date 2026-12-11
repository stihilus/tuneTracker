'use strict';

/* ==========================================================================
   TuneTracker
   Sections: config, helpers, storage, API, audio engine, player, visualizer,
   views (genres / station lists / search), volume, keyboard, backgrounds, init
   ========================================================================== */

// ---------- Config ----------

const CATEGORIES = [
    { id: 'metal', label: 'METAL' },
    { id: 'ambient', label: 'AMBIENT' },
    { id: 'electronic', label: 'ELECTRONIC' },
    { id: 'classical', label: 'CLASSICAL' },
    { id: 'rock', label: 'ROCK' },
    { id: 'jazz', label: 'JAZZ' },
    { id: 'hiphop', label: 'HIP-HOP' },
    { id: 'blues', label: 'BLUES' },
    { id: 'indie', label: 'INDIE' },
    { id: 'lofi', label: 'LOFI' },
    { id: 'techno', label: 'TECHNO' },
    { id: 'world', label: 'WORLD' },
    { id: 'game', label: 'GAME MUSIC' },
    { id: 'punk', label: 'PUNK' },
    { id: 'reggae', label: 'REGGAE' },
    { id: 'soul', label: 'SOUL' },
    { id: 'funk', label: 'FUNK' },
    { id: 'country', label: 'COUNTRY' },
    { id: 'disco', label: 'DISCO' },
    { id: 'house', label: 'HOUSE' },
    { id: 'trance', label: 'TRANCE' },
    { id: 'synthwave', label: 'SYNTHWAVE' },
    { id: 'latin', label: 'LATIN' },
    { id: 'jazz-funk', label: 'JAZZ FUNK' },
    { id: 'dnb', label: 'DRUM & BASS' },
    { id: 'psytrance', label: 'PSY TRANCE' },
    { id: 'darkwave', label: 'DARKWAVE' },
    { id: 'industrial', label: 'INDUSTRIAL' },
    { id: 'folk', label: 'FOLK' },
    { id: 'gospel', label: 'GOSPEL' },
    { id: 'meditation', label: 'MEDITATION' },
    { id: 'christmas', label: 'CHRISTMAS' },
    { id: 'oldies', label: 'OLDIES' }
];
const CATEGORY_BY_ID = new Map(CATEGORIES.map(category => [category.id, category]));

const FALLBACK_SERVERS = [
    'https://de1.api.radio-browser.info',
    'https://de2.api.radio-browser.info',
    'https://fr1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info'
];

const backgroundImages = [
    'backgrounds/aj-rivera-iZtcyFF1sDM-unsplash.jpg',
    'backgrounds/amritansh-dubey-1eWgAktO2_Y-unsplash.jpg',
    'backgrounds/amritansh-dubey-Vq7pqdCN0Bo-unsplash.jpg',
    'backgrounds/background1.png',
    'backgrounds/danny-taing-oWMMRXJS4Ak-unsplash.jpg',
    'backgrounds/flavio-mori-vdkDCxSRQSY-unsplash.jpg',
    'backgrounds/haley-truong-KB6liFYE3ao-unsplash.jpg',
    'backgrounds/joel-de-vriend-qZ6if8WXl7E-unsplash.jpg',
    'backgrounds/julian-lozano-7KsEAafSnWk-unsplash.jpg',
    'backgrounds/luca-ferrario-btwfiqepL_A-unsplash.jpg',
    'backgrounds/nico-herrndobler-WtUxXuDlNi4-unsplash.jpg'
];

const FAVORITES_STORAGE_KEY = 'favorites';
const VOLUME_STORAGE_KEY = 'tunetracker-volume';
const VISUALIZER_STORAGE_KEY = 'tunetracker-visualizer';
const DEFAULT_TITLE = document.title;
const IDLE_TEXT = 'Press play for a random station';
const STATION_CACHE_MS = 10 * 60 * 1000;
const FAVORITE_CHANCE = 0.3;
const RANDOM_ATTEMPTS = 5;

const STATUS_LABELS = {
    idle: 'Ready',
    connecting: 'Connecting',
    playing: 'Live',
    buffering: 'Buffering',
    paused: 'Paused',
    error: 'No signal'
};

const HEART_SVG = '<svg viewBox="-1 -1 11 10" aria-hidden="true"><path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>';

// ---------- Elements ----------

const playerEl = document.getElementById('player');
const plainAudio = document.getElementById('audio-player');
const playBtn = document.getElementById('play');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const muteBtn = document.getElementById('mute');
const volumeControlEl = document.getElementById('volume-control');
const volumeSlider = document.getElementById('volume');
const volumeValueEl = document.getElementById('volume-value');
const currentTrackEl = document.getElementById('current-track');
const marqueeEl = currentTrackEl.querySelector('.marquee');
const currentMetaEl = document.getElementById('current-meta');
const currentFormatEl = document.getElementById('current-format');
const playbackStatusEl = document.getElementById('playback-status');
const stationArtEl = document.getElementById('station-art');
const favCurrentBtn = document.getElementById('fav-current');
const visualizerBtn = document.getElementById('visualizer-btn');
const visualizerCanvas = document.getElementById('visualizer');
const searchInput = document.getElementById('searchInput');
const searchClearBtn = document.getElementById('search-clear');
const listHeaderEl = document.getElementById('list-header');
const listTitleEl = document.getElementById('list-title');
const listCountEl = document.getElementById('list-count');
const backButton = document.getElementById('back');
const categoriesEl = document.getElementById('categories');
const stationListElement = document.getElementById('station-list');
const notification = document.getElementById('notification');

// ---------- Helpers ----------

function escapeHtml(text = '') {
    return String(text).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function hostOf(url) {
    try {
        return new URL(url, location.href).host;
    } catch (error) {
        return url;
    }
}

function isTypingTarget(target) {
    return target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
}

function sameStation(a, b) {
    return Boolean(a && b && a.url === b.url && a.name === b.name);
}

function stationTags(station, limit = 2) {
    if (!station || !station.tags) return '';
    return station.tags.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, limit).join(', ');
}

function stationFormat(station) {
    const parts = [];
    if (station.codec) parts.push(String(station.codec).toUpperCase());
    if (station.bitrate) parts.push(`${station.bitrate} kbps`);
    return parts.join(' · ');
}

function resolveArtUrl(source) {
    if (!source) return '';
    let resolved = String(source).trim();
    if (resolved.startsWith('//')) resolved = `https:${resolved}`;
    // http artwork would be blocked on an https page, so try the https version
    if (location.protocol === 'https:' && resolved.startsWith('http://')) {
        resolved = `https://${resolved.slice(7)}`;
    }
    return /^(https?:|data:image\/)/.test(resolved) ? resolved : '';
}

// ---------- Storage ----------

function readStorage(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        return null;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        // Private mode or full storage: the app still works for this session
    }
}

function loadFavorites() {
    let stored = [];
    try {
        stored = JSON.parse(readStorage(FAVORITES_STORAGE_KEY)) || [];
    } catch (error) {
        stored = [];
    }
    if (!Array.isArray(stored)) return [];
    return stored.filter(fav => fav && fav.name && fav.url).map(fav => ({
        name: fav.name,
        url: fav.url,
        bitrate: fav.bitrate || fav.bit_rate || null,
        codec: fav.codec || '',
        votes: fav.votes || 0,
        favicon: fav.favicon || '',
        tags: fav.tags || ''
    }));
}

let favorites = loadFavorites();

function isInFavorites(station) {
    return favorites.some(fav => sameStation(fav, station));
}

// ---------- Notifications ----------

let notificationTimer = null;

function showNotification(message, duration = 3500) {
    notification.textContent = message;
    notification.classList.add('visible');
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => notification.classList.remove('visible'), duration);
}

// ---------- Radio Browser API ----------

let serversPromise = null;
const stationCache = new Map();

async function fetchJson(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

// The server list is fetched once per visit instead of before every request
function getServers() {
    if (!serversPromise) {
        serversPromise = fetchJson('https://all.api.radio-browser.info/json/servers', 5000)
            .then(list => shuffle([...new Set(list.map(server => `https://${server.name}`))]))
            .catch(() => [])
            .then(list => (list.length ? list : shuffle(FALLBACK_SERVERS)));
    }
    return serversPromise;
}

async function apiGet(path, params) {
    const servers = await getServers();
    let lastError = new Error('No radio servers available');
    for (const server of servers.slice(0, 4)) {
        try {
            const data = await fetchJson(`${server}${path}?${new URLSearchParams(params)}`, 8000);
            // Keep the server that answered at the front for the next request
            const position = servers.indexOf(server);
            if (position > 0) {
                servers.splice(position, 1);
                servers.unshift(server);
            }
            return data;
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError;
}

function normalizeStations(rawStations) {
    const seenUrls = new Set();
    const seenNames = new Set();
    return rawStations
        .filter(station =>
            station.url_resolved &&
            station.name && station.name.trim() &&
            !station.broken &&
            station.bitrate >= 64 &&
            station.votes > 0
        )
        .sort((a, b) => (b.votes - a.votes) || (b.bitrate - a.bitrate))
        .map(station => ({
            name: station.name.replace(/\s+/g, ' ').trim(),
            url: station.url_resolved,
            bitrate: station.bitrate,
            codec: station.codec,
            votes: station.votes,
            favicon: station.favicon,
            tags: station.tags
        }))
        // The API lists many stations more than once; keep the most voted copy
        .filter(station => {
            const nameKey = station.name.toLowerCase();
            if (seenUrls.has(station.url) || seenNames.has(nameKey)) return false;
            seenUrls.add(station.url);
            seenNames.add(nameKey);
            return true;
        });
}

function fetchRadioBrowserStations(category) {
    const cached = stationCache.get(category);
    if (cached && Date.now() - cached.time < STATION_CACHE_MS) return cached.promise;

    const promise = apiGet(`/json/stations/bytagexact/${encodeURIComponent(category.toLowerCase())}`, {
        limit: '100',
        order: 'votes',
        reverse: 'true',
        hidebroken: 'true',
        offset: '0',
        codec: 'mp3,aac',
        has_extended_info: 'true'
    }).then(normalizeStations);

    stationCache.set(category, { promise, time: Date.now() });
    promise.catch(() => stationCache.delete(category));
    return promise;
}

function searchStationsAPI(searchTerm) {
    return apiGet('/json/stations/search', {
        name: searchTerm,
        limit: '100',
        order: 'votes',
        reverse: 'true',
        hidebroken: 'true'
    }).then(normalizeStations);
}

// ---------- Audio engine ----------
// Two <audio> elements: one routed through Web Audio (needs a CORS-enabled
// stream, gives real spectrum data) and a plain one that plays anything.
// Each station tries the analysed path first and falls back to the plain one.

const corsAudio = new Audio();
corsAudio.crossOrigin = 'anonymous';
corsAudio.preload = 'none';

const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const AudioContextClass = window.AudioContext || window.webkitAudioContext;

const analysis = {
    ctx: null,
    analyser: null,
    gain: null,
    // iOS suspends Web Audio in the background, which would stop the radio
    // when the screen locks. Plain playback is used there instead.
    disabled: IS_IOS || !AudioContextClass,
    strikes: 0
};

let activeAudio = plainAudio;
let audioUnlocked = false;
let silenceTimer = null;
const noCorsHosts = new Set();

function setupAnalysis() {
    if (analysis.disabled || analysis.ctx) return;
    try {
        const ctx = new AudioContextClass({ latencyHint: 'playback' });
        const source = ctx.createMediaElementSource(corsAudio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 4096;
        analyser.smoothingTimeConstant = 0.5;
        const gain = ctx.createGain();
        source.connect(analyser);
        analyser.connect(gain);
        gain.connect(ctx.destination);
        analysis.ctx = ctx;
        analysis.analyser = analyser;
        analysis.gain = gain;
        ctx.addEventListener('statechange', () => {
            if (ctx.state !== 'running' && activeAudio === corsAudio && isStreamActive()) {
                ctx.resume().catch(() => {});
            }
        });
        applyVolume();
    } catch (error) {
        console.error('Visualizer audio setup failed:', error);
        analysis.disabled = true;
    }
}

function createSilentClipUrl() {
    const sampleCount = 2205;
    const buffer = new ArrayBuffer(44 + sampleCount);
    const view = new DataView(buffer);
    const writeText = (offset, text) => {
        for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };
    writeText(0, 'RIFF');
    view.setUint32(4, 36 + sampleCount, true);
    writeText(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 44100, true);
    view.setUint32(28, 44100, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    writeText(36, 'data');
    view.setUint32(40, sampleCount, true);
    new Uint8Array(buffer, 44).fill(128);
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

// Browsers only let audio start from a user gesture. Random play fetches a
// station list first, so both elements are primed inside the first gesture.
function unlockAudio(event) {
    if (audioUnlocked) return;
    // Tab, Escape and modifier keys do not count as a gesture for audio
    if (event && event.type === 'keydown' && /^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock)$/.test(event.key)) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audioUnlocked = true;
    setupAnalysis();
    if (analysis.ctx && analysis.ctx.state !== 'running') {
        analysis.ctx.resume().catch(() => {});
    }
    const silentUrl = createSilentClipUrl();
    [plainAudio, corsAudio].forEach((element) => {
        if (element.dataset.live === '1') return;
        try {
            element.src = silentUrl;
            const attempt = element.play();
            if (attempt && attempt.then) {
                attempt.then(() => {
                    if (element.dataset.live !== '1') element.pause();
                }).catch(() => {});
            }
        } catch (error) {
            // Ignored: the real play() call reports problems to the user
        }
    });
}

function stopElement(element) {
    element.dataset.live = '';
    try {
        element.pause();
        element.removeAttribute('src');
        element.load();
    } catch (error) {
        // Nothing to stop
    }
}

function stopStreams() {
    clearInterval(silenceTimer);
    clearTimeout(stallTimer);
    stopElement(plainAudio);
    stopElement(corsAudio);
}

function tryPlay(element, url, timeoutMs) {
    element.dataset.live = '1';
    element.src = url;
    return new Promise((resolve) => {
        let settled = false;
        const finish = (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };
        const timer = setTimeout(() => finish('timeout'), timeoutMs);
        let attempt;
        try {
            attempt = element.play();
        } catch (error) {
            finish('error');
            return;
        }
        if (attempt && attempt.then) {
            attempt.then(
                () => finish('ok'),
                (error) => finish(error && error.name === 'NotAllowedError' ? 'blocked' : 'error')
            );
        } else {
            finish('ok');
        }
    });
}

async function analysisReadyFor(url) {
    if (analysis.disabled || !analysis.ctx || noCorsHosts.has(hostOf(url))) return false;
    if (analysis.ctx.state !== 'running') {
        try {
            await Promise.race([analysis.ctx.resume(), delay(1500)]);
        } catch (error) {
            return false;
        }
    }
    return analysis.ctx.state === 'running';
}

// Returns 'ok', 'failed', 'blocked' (autoplay policy) or 'stale' (superseded)
async function connectStream(url, token) {
    const useAnalysis = await analysisReadyFor(url);
    if (token !== playToken) return 'stale';

    const attempts = useAnalysis ? [corsAudio, plainAudio] : [plainAudio];
    for (const element of attempts) {
        const result = await tryPlay(element, url, element === corsAudio ? 10000 : 15000);
        if (token !== playToken) return 'stale';
        if (result === 'ok') {
            activeAudio = element;
            if (element === plainAudio && useAnalysis) noCorsHosts.add(hostOf(url));
            if (element === corsAudio) watchForSilence();
            return 'ok';
        }
        stopElement(element);
        if (result === 'blocked') return 'blocked';
    }
    return 'failed';
}

// Safety net: if the analysed path reports playback but produces pure digital
// silence, the browser is not routing it properly. Replay it the plain way.
function watchForSilence() {
    clearInterval(silenceTimer);
    const samples = new Uint8Array(256);
    let silentChecks = 0;
    silenceTimer = setInterval(() => {
        if (activeAudio !== corsAudio || state !== 'playing' || !analysis.analyser) return;
        analysis.analyser.getByteTimeDomainData(samples);
        const silent = samples.every(sample => sample === 128);
        silentChecks = silent ? silentChecks + 1 : 0;
        if (silentChecks >= 5 && currentStation) {
            clearInterval(silenceTimer);
            noCorsHosts.add(hostOf(currentStation.url));
            analysis.strikes += 1;
            if (analysis.strikes >= 2) analysis.disabled = true;
            playStation(currentStation, { fromHistory: true });
        }
    }, 1000);
}

// ---------- Player state ----------

let state = 'idle';
let currentStation = null;
let playToken = 0;
let stallTimer = null;
let lastReconnect = 0;
let stationBeforeRandom = null;
const failedUrls = new Set();
const playHistory = [];
let historyPosition = -1;

function isStreamActive() {
    return state === 'playing' || state === 'buffering';
}

function isBusy() {
    return state === 'connecting' || isStreamActive();
}

function setState(nextState) {
    state = nextState;
    playerEl.dataset.state = nextState;
    playbackStatusEl.textContent = STATUS_LABELS[nextState] || '';

    const busy = isBusy();
    playBtn.classList.toggle('is-active', busy);
    playBtn.setAttribute('aria-label', busy ? 'Pause' : currentStation ? 'Play' : 'Play a random station');
    prevBtn.disabled = findInHistory(-1) === -1;

    document.title = currentStation && busy ? `${currentStation.name} · TuneTracker` : DEFAULT_TITLE;
    if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = busy ? 'playing' : currentStation ? 'paused' : 'none';
    }

    updateStationRows();
    visualizer.wake();
}

function setTrackText(text) {
    marqueeEl.textContent = text;
    currentTrackEl.title = text;
    updateMarquee();
}

function updateMarquee() {
    currentTrackEl.classList.remove('is-scrolling');
    requestAnimationFrame(() => {
        const overflow = marqueeEl.scrollWidth - currentTrackEl.clientWidth;
        if (overflow > 4) {
            currentTrackEl.style.setProperty('--marquee-shift', `${-overflow}px`);
            currentTrackEl.style.setProperty('--marquee-time', `${Math.max(7, 5 + overflow / 18)}s`);
            currentTrackEl.classList.add('is-scrolling');
        }
    });
}

function setStationArt(source) {
    const resolved = resolveArtUrl(source);
    stationArtEl.hidden = true;
    if (!resolved) {
        stationArtEl.removeAttribute('src');
        return;
    }
    stationArtEl.src = resolved;
}

stationArtEl.addEventListener('load', () => {
    // Tracking pixels and broken placeholders are not worth showing
    stationArtEl.hidden = stationArtEl.naturalWidth < 16;
    updateMarquee();
});
stationArtEl.addEventListener('error', () => {
    stationArtEl.hidden = true;
});

function updateNowPlayingInfo(station, placeholder) {
    if (!station) {
        setTrackText(placeholder || IDLE_TEXT);
        currentMetaEl.textContent = placeholder ? '' : 'Or pick a genre below';
        currentFormatEl.textContent = '';
        setStationArt(null);
        favCurrentBtn.hidden = true;
        return;
    }

    setTrackText(station.name);
    currentMetaEl.textContent = stationTags(station, 3);
    currentFormatEl.textContent = stationFormat(station);
    setStationArt(station.favicon);
    favCurrentBtn.hidden = false;
    updateFavoriteButtons();
}

function updateMediaSession(station) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    try {
        const art = resolveArtUrl(station.favicon);
        navigator.mediaSession.metadata = new MediaMetadata({
            title: station.name,
            artist: stationTags(station, 3) || 'Live radio',
            album: 'TuneTracker',
            artwork: art ? [{ src: art }] : [{ src: 'favicon.png', sizes: '256x256', type: 'image/png' }]
        });
    } catch (error) {
        // Metadata is a nice-to-have
    }
}

function pushHistory(station) {
    if (sameStation(playHistory[historyPosition], station)) return;
    playHistory.splice(historyPosition + 1);
    playHistory.push(station);
    if (playHistory.length > 50) playHistory.shift();
    historyPosition = playHistory.length - 1;
}

function dropFromHistory(station) {
    const position = playHistory.lastIndexOf(station);
    if (position === -1) return;
    playHistory.splice(position, 1);
    if (historyPosition >= position) historyPosition -= 1;
}

// Returns 'ok', 'failed', 'blocked' or 'stale'
async function playStation(station, options = {}) {
    if (!station) {
        showNotification('Station not found');
        return 'failed';
    }

    const token = options.token || ++playToken;
    const previousStation = currentStation;
    stopStreams();

    currentStation = station;
    if (!options.fromHistory) pushHistory(station);
    updateNowPlayingInfo(station);
    setState('connecting');

    const result = await connectStream(station.url, token);
    if (result === 'stale') return result;

    if (result === 'ok') {
        stationBeforeRandom = null;
        failedUrls.delete(station.url);
        updateMediaSession(station);
        setState('playing');
        return result;
    }

    if (result === 'blocked') {
        setState('paused');
        showNotification('Your browser blocked playback. Press play to start.');
        return result;
    }

    failedUrls.add(station.url);

    if (options.quiet) {
        // Random play moves on to another station, keep the display calm
        if (!options.fromHistory) dropFromHistory(station);
        currentStation = previousStation;
        updateStationRows();
        return result;
    }

    setState('error');
    showNotification(`Can't reach ${station.name}. Try another station.`);
    return result;
}

async function getRandomStation(exclude) {
    const isCandidate = station => !failedUrls.has(station.url) && !sameStation(station, exclude);

    const favoriteCandidates = favorites.filter(isCandidate);
    if (favoriteCandidates.length > 0 && Math.random() < FAVORITE_CHANCE) {
        return favoriteCandidates[Math.floor(Math.random() * favoriteCandidates.length)];
    }

    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const stations = (await fetchRadioBrowserStations(category.id)).filter(isCandidate);
    if (!stations.length) return null;
    return stations[Math.floor(Math.random() * stations.length)];
}

// Picks a random station and quietly skips dead streams until one plays
async function playRandomStation() {
    const token = ++playToken;
    const previous = currentStation || stationBeforeRandom;
    stopStreams();
    stationBeforeRandom = previous;
    currentStation = null;
    updateNowPlayingInfo(null, 'Finding a station');
    setState('connecting');

    let apiFailed = false;
    for (let attempt = 0; attempt < RANDOM_ATTEMPTS; attempt++) {
        let station = null;
        try {
            station = await getRandomStation(previous);
            apiFailed = false;
        } catch (error) {
            console.error('Error fetching random station:', error);
            apiFailed = true;
        }
        if (token !== playToken) return;
        if (!station) continue;

        const result = await playStation(station, { quiet: true, token });
        if (result !== 'failed') return;
        if (token !== playToken) return;
        updateNowPlayingInfo(null, 'Trying another station');
    }

    if (token !== playToken) return;
    currentStation = previous;
    stationBeforeRandom = null;
    updateNowPlayingInfo(currentStation);
    setState(currentStation ? 'paused' : 'idle');
    showNotification(apiFailed
        ? "Can't reach the station directory. Check your connection."
        : "Couldn't find a working station. Try again.");
}

function pausePlayback() {
    playToken += 1;
    stopStreams();
    if (!currentStation && stationBeforeRandom) currentStation = stationBeforeRandom;
    stationBeforeRandom = null;
    updateNowPlayingInfo(currentStation);
    setState(currentStation ? 'paused' : 'idle');
}

// Radio is live: resuming reconnects instead of playing a stale buffer
function togglePlayback() {
    if (isBusy()) {
        pausePlayback();
    } else if (currentStation) {
        playStation(currentStation, { fromHistory: true });
    } else {
        playRandomStation();
    }
}

// Previous really goes back to the station you heard before
function findInHistory(direction) {
    for (let i = historyPosition + direction; i >= 0 && i < playHistory.length; i += direction) {
        if (!failedUrls.has(playHistory[i].url)) return i;
    }
    return -1;
}

function playPreviousStation() {
    const position = findInHistory(-1);
    if (position === -1) return;
    historyPosition = position;
    playStation(playHistory[position], { fromHistory: true });
}

// Next walks forward if you went back, otherwise it finds something new
function playNextStation() {
    const position = findInHistory(1);
    if (position !== -1) {
        historyPosition = position;
        playStation(playHistory[position], { fromHistory: true });
    } else {
        playRandomStation();
    }
}

function handleStreamLost(element) {
    if (element !== activeAudio || element.dataset.live !== '1' || !isStreamActive() || !currentStation) return;
    const now = Date.now();
    if (now - lastReconnect > 30000) {
        lastReconnect = now;
        playStation(currentStation, { fromHistory: true });
        return;
    }
    playToken += 1;
    stopStreams();
    setState('error');
    showNotification('The stream dropped. Press play to reconnect.');
}

[plainAudio, corsAudio].forEach((element) => {
    element.addEventListener('playing', () => {
        if (element !== activeAudio || element.dataset.live !== '1') return;
        clearTimeout(stallTimer);
        if (state === 'buffering') setState('playing');
    });
    element.addEventListener('waiting', () => {
        if (element !== activeAudio || element.dataset.live !== '1' || state !== 'playing') return;
        setState('buffering');
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => handleStreamLost(element), 15000);
    });
    element.addEventListener('error', () => handleStreamLost(element));
    element.addEventListener('ended', () => handleStreamLost(element));
});

if ('mediaSession' in navigator) {
    const actions = {
        play: () => { if (!isBusy()) togglePlayback(); },
        pause: () => { if (isBusy()) pausePlayback(); },
        stop: () => { if (isBusy()) pausePlayback(); },
        previoustrack: playPreviousStation,
        nexttrack: playNextStation
    };
    Object.entries(actions).forEach(([action, handler]) => {
        try {
            navigator.mediaSession.setActionHandler(action, handler);
        } catch (error) {
            // Action not supported in this browser
        }
    });
}

// ---------- Favorites ----------

function toggleFavorite(station) {
    if (!station) return;
    const index = favorites.findIndex(fav => sameStation(fav, station));
    if (index !== -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push({ ...station });
    }
    writeStorage(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    updateFavoriteButtons();
    updateFavoritesCount();
}

function setHeartState(button, active) {
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? 'Remove from favorites' : 'Add to favorites');
}

function updateFavoriteButtons() {
    if (currentStation) setHeartState(favCurrentBtn, isInFavorites(currentStation));
    stationListElement.querySelectorAll('.station').forEach((row) => {
        const station = viewStations[Number(row.dataset.index)];
        const heart = row.querySelector('.heart');
        if (station && heart) setHeartState(heart, isInFavorites(station));
    });
}

function updateFavoritesCount() {
    const countEl = categoriesEl.querySelector('.category-count');
    if (countEl) countEl.textContent = favorites.length ? String(favorites.length) : '';
}

// ---------- Visualizer ----------
// Winamp-style spectrum analyser drawn as pixel blocks. Click to switch
// between spectrum, oscilloscope and off.

const visualizer = (() => {
    const MODES = ['bars', 'scope', 'off'];
    const MODE_NAMES = { bars: 'Spectrum', scope: 'Oscilloscope', off: 'Visualizer off' };
    const BAR_WIDTH = 6;
    const BAR_PITCH = 8;
    const ROW_HEIGHT = 3;
    const ROW_PITCH = 4;
    const INK = '#000';
    const OFF = '#d9d9d9';
    const FLOOR_DB = -72;
    const CEILING_DB = -24;
    const TILT_DB = 18;

    const context = visualizerCanvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const storedMode = readStorage(VISUALIZER_STORAGE_KEY);
    let mode = MODES.includes(storedMode) ? storedMode : (reducedMotion ? 'off' : 'bars');

    let width = 0;
    let height = 0;
    let barCount = 0;
    let rowCount = 0;
    let offsetX = 0;
    let levels = [];
    let peaks = [];
    let peakHold = [];
    let binEdges = [];
    let scopeGain = 0;
    let frequencyData = null;
    let timeData = null;
    let frameRequest = 0;
    let lastFrame = 0;

    function resize() {
        const rect = visualizerCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const ratio = window.devicePixelRatio || 1;
        width = Math.floor(rect.width);
        height = Math.floor(rect.height);
        visualizerCanvas.width = Math.round(width * ratio);
        visualizerCanvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);

        barCount = Math.max(1, Math.floor((width + (BAR_PITCH - BAR_WIDTH)) / BAR_PITCH));
        rowCount = Math.max(1, Math.floor((height + (ROW_PITCH - ROW_HEIGHT)) / ROW_PITCH));
        offsetX = Math.floor((width - (barCount * BAR_PITCH - (BAR_PITCH - BAR_WIDTH))) / 2);
        levels = new Array(barCount).fill(0);
        peaks = new Array(barCount).fill(0);
        peakHold = new Array(barCount).fill(0);
        binEdges = [];
        draw();
    }

    function source() {
        if (state === 'connecting') return 'sweep';
        if (isStreamActive()) {
            if (activeAudio === corsAudio && analysis.analyser) return 'live';
            if (state === 'playing') return 'simulated';
        }
        return 'none';
    }

    function computeBinEdges() {
        const binCount = analysis.analyser.frequencyBinCount;
        const hzPerBin = analysis.ctx.sampleRate / 2 / binCount;
        const minHz = 45;
        const maxHz = Math.min(16000, analysis.ctx.sampleRate / 2);
        binEdges = [];
        for (let i = 0; i <= barCount; i++) {
            binEdges.push(minHz * Math.pow(maxHz / minHz, i / barCount) / hzPerBin);
        }
    }

    function liveTargets(targets) {
        const analyser = analysis.analyser;
        if (!frequencyData || frequencyData.length !== analyser.frequencyBinCount) {
            frequencyData = new Float32Array(analyser.frequencyBinCount);
        }
        if (binEdges.length !== barCount + 1) computeBinEdges();
        analyser.getFloatFrequencyData(frequencyData);

        const lastBin = frequencyData.length - 1;
        for (let i = 0; i < barCount; i++) {
            const low = binEdges[i];
            const high = binEdges[i + 1];
            let value;
            if (high - low < 1) {
                // Bass bars are narrower than one FFT bin: interpolate
                const center = Math.min(lastBin, (low + high) / 2);
                const base = Math.floor(center);
                const next = Math.min(lastBin, base + 1);
                value = frequencyData[base] + (frequencyData[next] - frequencyData[base]) * (center - base);
            } else {
                value = -Infinity;
                for (let bin = Math.floor(low); bin < high && bin <= lastBin; bin++) {
                    if (frequencyData[bin] > value) value = frequencyData[bin];
                }
            }
            // Music has less energy up high: lift the treble so the display
            // reads evenly, then map FLOOR_DB..CEILING_DB onto the bar height
            // A silent analyser reports -Infinity, which must not leak NaN into the bars
            if (!Number.isFinite(value)) {
                targets[i] = 0;
                continue;
            }
            const decibels = value + TILT_DB * (i / Math.max(1, barCount - 1));
            const level = clamp((decibels - FLOOR_DB) / (CEILING_DB - FLOOR_DB), 0, 1);
            targets[i] = Math.pow(level, 1.3);
        }
    }

    // Stations without CORS headers cannot be analysed by the browser.
    // They get a generated animation so the display stays alive.
    function simulatedTargets(targets, time) {
        const beat = Math.exp(-((time * 2.05) % 1) * 5);
        for (let i = 0; i < barCount; i++) {
            const position = i / Math.max(1, barCount - 1);
            const envelope = 0.8 - 0.25 * position;
            const wobble = 0.5 + 0.5 *
                Math.sin(time * (1.7 + (i * 0.37) % 1.9) + i * 1.9) *
                Math.sin(time * (0.9 + (i * 0.53) % 1.3) + i * 0.6);
            const kick = beat * clamp(1 - position * 3.5, 0, 1) * 0.35;
            const shimmer = Math.random() * 0.08;
            targets[i] = clamp(envelope * (0.35 + 0.65 * wobble) + kick + shimmer, 0, 1);
        }
    }

    function sweepTargets(targets, time) {
        const phase = (time / 1.1) % 2;
        const head = (phase < 1 ? phase : 2 - phase) * (barCount - 1);
        for (let i = 0; i < barCount; i++) {
            targets[i] = Math.abs(i - head) < 1.5 ? 2.4 / rowCount : 0;
        }
    }

    function updateLevels(delta, time) {
        const targets = new Array(barCount).fill(0);
        const from = source();
        if (from === 'live') liveTargets(targets);
        else if (from === 'simulated') simulatedTargets(targets, time);
        else if (from === 'sweep') sweepTargets(targets, time);

        let energy = 0;
        for (let i = 0; i < barCount; i++) {
            levels[i] = targets[i] > levels[i] ? targets[i] : Math.max(targets[i], levels[i] - 1.9 * delta);
            if (from === 'sweep') {
                peaks[i] = 0;
            } else if (levels[i] >= peaks[i]) {
                peaks[i] = levels[i];
                peakHold[i] = 0.45;
            } else {
                peakHold[i] -= delta;
                if (peakHold[i] <= 0) peaks[i] = Math.max(0, peaks[i] - 0.55 * delta);
            }
            energy += levels[i] + peaks[i];
        }
        return energy;
    }

    function drawBars() {
        for (let i = 0; i < barCount; i++) {
            const x = offsetX + i * BAR_PITCH;
            const lit = Math.round(levels[i] * rowCount);
            const peakRow = Math.round(peaks[i] * rowCount);

            context.fillStyle = lit > 0 ? INK : OFF;
            context.fillRect(x, height - ROW_HEIGHT, BAR_WIDTH, ROW_HEIGHT);

            context.fillStyle = INK;
            for (let row = 1; row < lit; row++) {
                context.fillRect(x, height - ROW_HEIGHT - row * ROW_PITCH, BAR_WIDTH, ROW_HEIGHT);
            }
            if (peakRow > lit && peakRow > 1) {
                context.fillRect(x, height - ROW_HEIGHT - (peakRow - 1) * ROW_PITCH, BAR_WIDTH, ROW_HEIGHT);
            }
        }
    }

    function updateScope(delta) {
        const from = source();
        const target = from === 'live' || from === 'simulated' ? 1 : 0;
        scopeGain += (target - scopeGain) * Math.min(1, delta * 8);
        if (scopeGain < 0.01 && target === 0) scopeGain = 0;
        return scopeGain;
    }

    function drawScope(time) {
        const from = source();
        const step = 2;
        const columns = Math.floor(width / step);
        const middle = Math.floor(height / 2) - 1;
        const useLive = from === 'live';

        if (useLive) {
            if (!timeData || timeData.length !== analysis.analyser.fftSize) {
                timeData = new Uint8Array(analysis.analyser.fftSize);
            }
            analysis.analyser.getByteTimeDomainData(timeData);
        }

        context.fillStyle = scopeGain > 0 || from === 'sweep' ? INK : OFF;
        let previousY = null;
        for (let column = 0; column < columns; column++) {
            const position = column / columns;
            let sample = 0;
            if (useLive) {
                sample = (timeData[Math.floor(position * 1024)] - 128) / 128;
            } else if (scopeGain > 0) {
                const swell = 0.55 + 0.45 * Math.sin(time * 2.3);
                sample = swell * (
                    0.5 * Math.sin(position * 19 + time * 9) +
                    0.3 * Math.sin(position * 47 - time * 13) +
                    0.15 * Math.sin(position * 113 + time * 21)
                );
            }
            if (from === 'sweep') {
                const head = ((time / 1.1) % 1) * columns;
                sample = Math.abs(column - head) < 3 ? 0.5 : 0;
            }

            const y = Math.round(clamp(middle - sample * scopeGainOr(from) * (height / 2 - 2), 0, height - 2));
            const top = previousY === null ? y : Math.min(previousY, y);
            const bottom = previousY === null ? y : Math.max(previousY, y);
            context.fillRect(column * step, top, step, bottom - top + 2);
            previousY = y;
        }
    }

    function scopeGainOr(from) {
        return from === 'sweep' ? 1 : scopeGain;
    }

    function draw(time = 0) {
        if (!width) return;
        context.clearRect(0, 0, width, height);
        if (mode === 'scope') drawScope(time);
        else drawBars();
    }

    function frame(now) {
        frameRequest = 0;
        const delta = Math.min(0.1, (now - lastFrame) / 1000 || 0.016);
        lastFrame = now;
        const time = now / 1000;

        let moving;
        if (mode === 'off') {
            levels.fill(0);
            peaks.fill(0);
            scopeGain = 0;
            moving = false;
        } else if (mode === 'scope') {
            moving = updateScope(delta) > 0;
        } else {
            moving = updateLevels(delta, time) > 0.001;
        }

        draw(time);
        if (mode !== 'off' && (moving || source() !== 'none')) schedule();
    }

    function schedule() {
        if (!frameRequest) frameRequest = requestAnimationFrame(frame);
    }

    function wake() {
        lastFrame = performance.now();
        schedule();
    }

    function cycleMode() {
        mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
        writeStorage(VISUALIZER_STORAGE_KEY, mode);
        levels.fill(0);
        peaks.fill(0);
        showNotification(MODE_NAMES[mode], 1200);
        wake();
    }

    visualizerBtn.addEventListener('click', cycleMode);
    if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(visualizerCanvas);
    } else {
        window.addEventListener('resize', resize);
    }
    resize();

    return { wake, resize };
})();

// ---------- Views ----------

let view = { type: 'genres' };
let viewStations = [];
let viewRequest = 0;
let searchTimeout = null;
let genresScrollTop = 0;

function renderCategories() {
    const favoritesButton = `
        <button type="button" class="category category--wide" data-category="favorites">
            <span>FAVORITES</span>
            <span class="category-count"></span>
        </button>`;
    categoriesEl.innerHTML = favoritesButton + CATEGORIES.map(category => `
        <button type="button" class="category" data-category="${escapeHtml(category.id)}">${escapeHtml(category.label)}</button>
    `).join('');
    updateFavoritesCount();
}

function showCategoriesView() {
    view = { type: 'genres' };
    viewRequest += 1;
    viewStations = [];
    stationListElement.hidden = true;
    stationListElement.innerHTML = '';
    listHeaderEl.hidden = true;
    categoriesEl.hidden = false;
    categoriesEl.scrollTop = genresScrollTop;
    searchInput.placeholder = 'Search all stations';
    updateFavoritesCount();
}

function showStationView(nextView, title) {
    if (!categoriesEl.hidden) genresScrollTop = categoriesEl.scrollTop;
    view = nextView;
    categoriesEl.hidden = true;
    listHeaderEl.hidden = false;
    stationListElement.hidden = false;
    stationListElement.scrollTop = 0;
    listTitleEl.textContent = title;
    listCountEl.textContent = '';
    searchInput.placeholder = nextView.type === 'search' ? 'Search all stations' : `Filter ${title}`;
}

function showListMessage(html, loading = false) {
    viewStations = [];
    listCountEl.textContent = '';
    stationListElement.innerHTML = `<li class="station-message${loading ? ' loading' : ''}">${html}</li>`;
}

function renderStationList(stations = []) {
    viewStations = stations;
    listCountEl.textContent = `${stations.length} ${stations.length === 1 ? 'station' : 'stations'}`;

    stationListElement.innerHTML = stations.map((station, index) => {
        const meta = [stationFormat(station), stationTags(station)].filter(Boolean).join(' · ');
        return `
            <li class="station" data-index="${index}">
                <button type="button" class="station-main" title="${escapeHtml(station.name)}">
                    <span class="station-name">${escapeHtml(station.name)}</span>
                    <span class="station-info" data-meta="${escapeHtml(meta)}">${escapeHtml(meta)}</span>
                </button>
                <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
                <button type="button" class="heart">${HEART_SVG}</button>
            </li>
        `;
    }).join('');

    updateStationRows();
    updateFavoriteButtons();
}

// Keeps rows in sync with the player without rebuilding the list
function updateStationRows() {
    stationListElement.querySelectorAll('.station').forEach((row) => {
        const station = viewStations[Number(row.dataset.index)];
        if (!station) return;
        const isCurrent = sameStation(station, currentStation) && state !== 'idle';
        const failed = failedUrls.has(station.url);
        row.classList.toggle('playing', isCurrent && state !== 'error');
        row.classList.toggle('failed', failed);
        const info = row.querySelector('.station-info');
        if (info) info.textContent = failed ? 'Unavailable right now' : info.dataset.meta;
        const main = row.querySelector('.station-main');
        if (main) main.setAttribute('aria-current', String(isCurrent));
    });
}

async function loadStations(categoryId) {
    const category = CATEGORY_BY_ID.get(categoryId);
    if (!category) return;
    const request = ++viewRequest;

    // The list opens right away so the tap always gets a response
    showStationView({ type: 'category', id: categoryId }, category.label);
    showListMessage('Loading stations', true);

    try {
        const stations = await fetchRadioBrowserStations(categoryId);
        if (request !== viewRequest) return;
        if (stations.length === 0) {
            showListMessage('No stations found for this genre.');
            return;
        }
        renderStationList(stations);
        applyLocalFilter();
    } catch (error) {
        console.error('Error loading stations:', error);
        if (request !== viewRequest) return;
        showListMessage(`Couldn't load stations. Check your connection.<br>
            <button type="button" class="text-btn" data-action="retry">TRY AGAIN</button>`);
    }
}

function displayFavorites() {
    viewRequest += 1;
    showStationView({ type: 'favorites' }, 'FAVORITES');
    if (favorites.length === 0) {
        showListMessage(`<strong>No favorites yet.</strong><br>Press the heart next to a station and it will be saved here.`);
        return;
    }
    // A copy: a station you un-heart stays visible until you leave the list
    renderStationList([...favorites]);
}

function applyLocalFilter() {
    if (view.type !== 'category' && view.type !== 'favorites') return;
    const term = searchInput.value.trim().toLowerCase();
    const rows = stationListElement.querySelectorAll('.station');
    let visible = 0;
    rows.forEach((row) => {
        const station = viewStations[Number(row.dataset.index)];
        const haystack = `${station.name} ${station.tags || ''}`.toLowerCase();
        const match = !term || haystack.includes(term);
        row.hidden = !match;
        if (match) visible += 1;
    });

    const existing = stationListElement.querySelector('.station-message');
    if (existing && rows.length) existing.remove();
    if (rows.length && term && visible === 0) {
        stationListElement.insertAdjacentHTML('beforeend', `
            <li class="station-message">Nothing in ${escapeHtml(listTitleEl.textContent)} matches <strong>${escapeHtml(term)}</strong>.<br>
                <button type="button" class="text-btn" data-action="search-all">SEARCH ALL STATIONS</button>
            </li>`);
    }
    if (rows.length) {
        listCountEl.textContent = term
            ? `${visible} of ${rows.length}`
            : `${rows.length} ${rows.length === 1 ? 'station' : 'stations'}`;
    }
}

function runGlobalSearch(term) {
    const request = ++viewRequest;
    showStationView({ type: 'search', term }, `"${term}"`);
    showListMessage('Searching', true);

    searchStationsAPI(term).then((stations) => {
        if (request !== viewRequest) return;
        if (stations.length === 0) {
            showListMessage(`No stations found for <strong>${escapeHtml(term)}</strong>.`);
            return;
        }
        renderStationList(stations);
    }).catch((error) => {
        console.error('Error searching stations:', error);
        if (request !== viewRequest) return;
        showListMessage(`Search failed. Check your connection.<br>
            <button type="button" class="text-btn" data-action="retry">TRY AGAIN</button>`);
    });
}

function handleSearchInput() {
    const term = searchInput.value.trim();
    searchClearBtn.hidden = searchInput.value.length === 0;
    clearTimeout(searchTimeout);

    // Inside a genre or favorites the box filters the list you are looking at
    if (view.type === 'category' || view.type === 'favorites') {
        applyLocalFilter();
        return;
    }

    if (term.length < 2) {
        if (view.type === 'search') showCategoriesView();
        return;
    }

    searchTimeout = setTimeout(() => {
        if (searchInput.value.trim() === term) runGlobalSearch(term);
    }, 400);
}

function clearSearch() {
    searchInput.value = '';
    handleSearchInput();
}

// Hash routing: the browser back button and swipe-back work, genres are linkable
function route() {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    clearTimeout(searchTimeout);
    searchInput.value = '';
    searchClearBtn.hidden = true;
    if (id === 'favorites') displayFavorites();
    else if (CATEGORY_BY_ID.has(id)) loadStations(id);
    else showCategoriesView();
}

function navigate(id) {
    history.pushState({ tuneTracker: true }, '', `#${encodeURIComponent(id)}`);
    route();
}

function handleBackNavigation() {
    if (view.type === 'search' || !location.hash) {
        clearTimeout(searchTimeout);
        searchInput.value = '';
        searchClearBtn.hidden = true;
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        showCategoriesView();
    } else if (history.state && history.state.tuneTracker) {
        history.back();
    } else {
        history.replaceState(null, '', location.pathname + location.search);
        route();
    }
}

categoriesEl.addEventListener('click', (event) => {
    const category = event.target.closest('.category');
    if (category) navigate(category.dataset.category);
});

stationListElement.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action) {
        if (action.dataset.action === 'retry') {
            if (view.type === 'search') runGlobalSearch(view.term);
            else if (view.type === 'category') loadStations(view.id);
        } else if (action.dataset.action === 'search-all') {
            const term = searchInput.value.trim();
            history.replaceState(null, '', location.pathname + location.search);
            if (term.length >= 2) runGlobalSearch(term);
        }
        return;
    }

    const row = event.target.closest('.station');
    if (!row) return;
    const station = viewStations[Number(row.dataset.index)];
    if (!station) return;

    if (event.target.closest('.heart')) {
        toggleFavorite(station);
    } else if (event.target.closest('.station-main')) {
        if (sameStation(station, currentStation) && isBusy()) pausePlayback();
        else playStation(station);
    }
});

// Arrow keys walk through the list when a row has focus
stationListElement.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = [...stationListElement.querySelectorAll('.station:not([hidden]) .station-main')];
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    event.stopPropagation();
    const target = buttons[index + (event.key === 'ArrowDown' ? 1 : -1)];
    if (target) target.focus();
});

backButton.addEventListener('click', handleBackNavigation);
searchInput.addEventListener('input', handleSearchInput);
searchClearBtn.addEventListener('click', () => {
    clearSearch();
    searchInput.focus();
});
window.addEventListener('popstate', route);

// ---------- Volume ----------

let volume = 100;
let muted = false;

(function restoreVolume() {
    const stored = parseInt(readStorage(VOLUME_STORAGE_KEY), 10);
    if (!Number.isNaN(stored)) volume = clamp(stored, 0, 100);

    // iOS ignores volume set from a web page: hide a control that cannot work
    const probe = new Audio();
    probe.volume = 0.5;
    if (probe.volume !== 0.5) {
        volumeControlEl.hidden = true;
        playerEl.classList.add('no-volume');
    }
})();

function applyVolume() {
    // Squared curve: the slider feels even instead of all the change sitting at the bottom
    const level = muted ? 0 : Math.pow(volume / 100, 2);
    plainAudio.volume = level;
    if (analysis.gain) {
        analysis.gain.gain.setTargetAtTime(level, analysis.ctx.currentTime, 0.015);
    }

    const silent = muted || volume === 0;
    volumeSlider.value = String(volume);
    volumeSlider.style.setProperty('--v', String(volume / 100));
    volumeSlider.setAttribute('aria-valuetext', silent ? 'Muted' : `${volume}%`);
    volumeValueEl.textContent = silent ? 'OFF' : String(volume);
    volumeControlEl.classList.toggle('muted', silent);
    muteBtn.setAttribute('aria-pressed', String(silent));
    muteBtn.setAttribute('aria-label', silent ? 'Unmute' : 'Mute');
}

function setVolume(value) {
    volume = clamp(Math.round(value), 0, 100);
    muted = false;
    writeStorage(VOLUME_STORAGE_KEY, String(volume));
    applyVolume();
}

function toggleMute() {
    if (volume === 0) {
        setVolume(50);
        return;
    }
    muted = !muted;
    applyVolume();
}

volumeSlider.addEventListener('input', (event) => setVolume(Number(event.target.value)));
muteBtn.addEventListener('click', toggleMute);
volumeControlEl.addEventListener('wheel', (event) => {
    event.preventDefault();
    setVolume(volume + (event.deltaY < 0 ? 5 : -5));
}, { passive: false });

// ---------- Controls + keyboard ----------

// Capture phase: runs before the button handlers, inside the same user gesture
document.addEventListener('click', unlockAudio, true);
document.addEventListener('keydown', unlockAudio, true);

playBtn.addEventListener('click', togglePlayback);
prevBtn.addEventListener('click', playPreviousStation);
nextBtn.addEventListener('click', playNextStation);
favCurrentBtn.addEventListener('click', () => toggleFavorite(currentStation));

document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === 'Escape') {
        if (searchInput.value) clearSearch();
        else if (document.activeElement === searchInput) searchInput.blur();
        else if (view.type !== 'genres') handleBackNavigation();
        return;
    }

    // Typing in search must never trigger player shortcuts
    if (isTypingTarget(event.target)) return;

    const onControl = event.target instanceof HTMLElement && event.target.closest('button, a, [role="button"]');

    switch (event.key) {
        case ' ':
            if (onControl) return; // Space activates the focused button
            event.preventDefault();
            togglePlayback();
            break;
        case 'ArrowLeft':
            event.preventDefault();
            playPreviousStation();
            break;
        case 'ArrowRight':
            event.preventDefault();
            playNextStation();
            break;
        case 'ArrowUp':
            event.preventDefault();
            setVolume(volume + 5);
            break;
        case 'ArrowDown':
            event.preventDefault();
            setVolume(volume - 5);
            break;
        case 'm':
        case 'M':
            toggleMute();
            break;
        case 'f':
        case 'F':
            toggleFavorite(currentStation);
            break;
        case '/':
            event.preventDefault();
            searchInput.focus();
            break;
        default:
    }
});

window.addEventListener('resize', updateMarquee);
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateMarquee);
}

// ---------- Background slideshow ----------

function getRandomBackground(exclude) {
    const pool = backgroundImages.filter(image => image !== exclude);
    const source = pool.length ? pool : backgroundImages;
    return source[Math.floor(Math.random() * source.length)];
}

function preloadImage(source) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(source);
        image.onerror = reject;
        image.src = source;
    });
}

function initBackgroundSlideshow() {
    const layers = document.querySelectorAll('.background-layer');
    // On phones the player covers the whole screen: skip the multi-MB photos
    const hasRoom = window.matchMedia('(min-width: 481px)');
    if (layers.length < 2 || backgroundImages.length === 0) return;

    let activeLayerIndex = -1;
    let currentBackground = null;
    let loading = false;

    // Each photo is fully loaded before the crossfade starts
    function showNext() {
        if (loading || !hasRoom.matches || document.hidden) return;
        loading = true;
        const nextBackground = getRandomBackground(currentBackground);
        preloadImage(nextBackground).then(() => {
            const nextLayerIndex = (activeLayerIndex + 1) % layers.length;
            layers[nextLayerIndex].style.backgroundImage = `url('${nextBackground}')`;
            layers[nextLayerIndex].classList.add('active');
            if (activeLayerIndex !== -1) layers[activeLayerIndex].classList.remove('active');
            activeLayerIndex = nextLayerIndex;
            currentBackground = nextBackground;
        }).catch(() => {}).then(() => {
            loading = false;
        });
    }

    showNext();
    setInterval(showNext, 10000);
    hasRoom.addEventListener('change', () => {
        if (activeLayerIndex === -1) showNext();
    });
}

// ---------- Init ----------

renderCategories();
applyVolume();
updateNowPlayingInfo(null);
setState('idle');
route();
initBackgroundSlideshow();
