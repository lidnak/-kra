/**
 * Okudum Web — Main SPA Controller
 * Features: Unified Home List, Personal & Group Tracking (Fixed + Flexible Modes),
 * Weekly/Monthly Sticky Calendar with Progressive Blur, Member Slot Rotation & Reorder,
 * Full-screen Cevşen & Kur'an Reader, Live Visual Customizer, and Optional Firebase Live Sync.
 */
import {
  GROUP_PRESETS,
  MONTHS_TR,
  WEEKDAYS_SHORT_TR,
  addDaysIso,
  buildGuideForGroup,
  buildGuideForPersonal,
  extractInviteCode,
  formatFriendlyDate,
  getMonthGridDates,
  getWeekDates,
  groupBasePosFromEffectiveSlot,
  groupDisplayTitle,
  groupDisplayUnit,
  groupEffectiveSlotForBase,
  groupEffectiveSlotForUser,
  groupEffectiveSlots,
  groupPositionForUser,
  groupTargetDays,
  groupTargetTextForDate,
  groupTargetTextForSlot,
  isGroupFlexible,
  parseIsoDate,
  todayIso
} from './presets.js';
import {
  FirebaseSyncBridge,
  createGuestUserId,
  loadCustomization,
  loadFirebaseConfig,
  loadLocalState,
  makeNewGroupPayload,
  saveCustomization,
  saveFirebaseConfig,
  saveLocalState
} from './storage.js';
import { ReadingGuideController } from './reader.js';
import { CustomizerStudioController, applyCustomizationToDom, resolveIsDark } from './customizer.js';

const appRoot = document.getElementById('app-root');
const readerRoot = document.getElementById('reader-root');
const sheetRoot = document.getElementById('sheet-root');
const customizerRoot = document.getElementById('customizer-root');
const toastRoot = document.getElementById('toast-root');

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast-pill';
  el.textContent = msg;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

const ICONS = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none"><path d="M2.8 5.3H3.9V15.5C3.9 16.5 4.5 17 5.5 17C7.9 17 10.4 17.1 12 18.4C13.6 17.1 16.1 17 18.5 17C19.5 17 20.1 16.5 20.1 15.5V5.3H21.2C21.8 5.3 22.2 5.7 22.2 6.3V17.4C22.2 18 21.8 18.5 21.1 18.5H14.8C13.8 19.9 10.2 19.9 9.2 18.5H2.9C2.2 18.5 1.8 18 1.8 17.4V6.3C1.8 5.7 2.2 5.3 2.8 5.3Z" fill="currentColor" fill-opacity="0.36"/><path d="M5.9 3.2C8.7 3.3 11.45 4.7 11.45 7.1V16.9C10.1 15.8 7.8 15.6 5.9 15.6C5.2 15.6 4.9 15.2 4.9 14.5V4.2C4.9 3.5 5.3 3.2 5.9 3.2Z" fill="currentColor" fill-opacity="0.96"/><path d="M18.1 3.2C15.3 3.3 12.55 4.7 12.55 7.1V16.9C13.9 15.8 16.2 15.6 18.1 15.6C18.8 15.6 19.1 15.2 19.1 14.5V4.2C19.1 3.5 18.7 3.2 18.1 3.2Z" fill="currentColor" fill-opacity="0.96"/><path d="M14.7 15.8H16.1V22.2L15.4 21.45L14.7 22.2Z" fill="currentColor" fill-opacity="0.66"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>'
};

const WEEKDAY_INITIALS_TR = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

function formatTrackerDetailTitle(itemName) {
  const trimmed = String(itemName || '').trim();
  if (!trimmed) return 'Okuma Takibi';
  const lower = trimmed.toLocaleLowerCase('tr-TR');
  if (lower.endsWith('takibi') || lower.endsWith('takip')) {
    return trimmed.charAt(0).toLocaleUpperCase('tr-TR') + trimmed.slice(1);
  }
  if (lower.includes('cevşen') || lower.includes('cevsen')) return 'Cevşen Takibi';
  if (lower.includes("kur'an") || lower.includes('kuran') || lower.includes('cüz') || lower.includes('hizb')) return "Kur'an Takibi";
  if (lower.includes('kitap')) return 'Kitap Takibi';
  if (lower.includes('risale')) return 'Risale Takibi';
  return `${trimmed.charAt(0).toLocaleUpperCase('tr-TR') + trimmed.slice(1)} Takibi`;
}

// ==================== APP STATE ====================
const state = {
  guestUid: createGuestUserId(),
  cloudUser: null,
  data: loadLocalState(),
  customization: loadCustomization(),
  route: { screen: 'home', type: null, id: null },
  selectedDateIso: todayIso(),
  calendarExpanded: false,
  calendarMonthCursor: parseIsoDate(todayIso())
};

function currentUid() {
  return state.cloudUser?.uid || state.guestUid;
}

function currentDisplayName() {
  return state.cloudUser?.displayName || state.data.displayName || 'Okuyucu';
}

function persistLocal() {
  if (!state.cloudUser) {
    saveLocalState(state.data);
  }
}

const readerCtrl = new ReadingGuideController(readerRoot, sheetRoot, showToast);
const customizerCtrl = new CustomizerStudioController(
  customizerRoot,
  () => state.customization,
  (next) => { state.customization = next; },
  showToast
);

const firebaseBridge = new FirebaseSyncBridge(
  (event) => {
    if (event.type === 'personalTrackers') state.data.personalTrackers = event.data;
    else if (event.type === 'personalCompletions') state.data.personalCompletions = event.data;
    else if (event.type === 'groups') state.data.groups = event.data;
    else if (event.type === 'groupDay') {
      state.data.groupDays[`${event.groupId}_${event.dateIso}`] = event.data;
    }
    renderApp();
  },
  (user) => {
    state.cloudUser = user;
    if (!user) {
      state.data = loadLocalState();
    } else {
      showToast(`Hoş geldiniz, ${user.displayName || 'Okuyucu'}`);
    }
    renderApp();
  },
  (err) => {
    showToast(err?.message || 'Firebase bağlantı hatası.');
  }
);

// ==================== HELPERS ====================
function getPersonalCompletedDates(trackerId) {
  return new Set(
    state.data.personalCompletions
      .filter((c) => c.trackerId === trackerId)
      .map((c) => c.dateIso)
  );
}

function getGroupCompletedUids(group, dateIso) {
  const dayDoc = state.data.groupDays[`${group.id}_${dateIso}`];
  const set = new Set(dayDoc?.completedUids || []);
  const lastMap = group.memberLastCompletedIso || {};
  Object.entries(lastMap).forEach(([uid, iso]) => {
    if (iso === dateIso) set.add(uid);
  });
  const members = new Set(group.memberUids || []);
  if (members.size) {
    return new Set([...set].filter((uid) => members.has(uid)));
  }
  return set;
}

function getUnifiedHomeItems() {
  const items = [
    ...state.data.groups.map((g) => ({ kind: 'group', id: g.id, item: g })),
    ...state.data.personalTrackers.map((p) => ({ kind: 'personal', id: p.id, item: p }))
  ];
  const order = state.data.orderIds || [];
  items.sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  return items;
}

function moveHomeItem(id, delta) {
  const items = getUnifiedHomeItems().map((x) => x.id);
  const idx = items.indexOf(id);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= items.length) return;
  [items[idx], items[nextIdx]] = [items[nextIdx], items[idx]];
  state.data.orderIds = items;
  persistLocal();
  renderApp();
}

function svgProgressRing(fraction, labelHtml, { isGreenCard = false, isPersonal = false, size = 56, strokeW = 4.6 } = {}) {
  const r = (size - strokeW) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, fraction));
  const dash = circ * (1 - clamped);
  const trackColor = isGreenCard
    ? 'color-mix(in srgb, var(--completed-text) 24%, transparent)'
    : 'var(--ring-track)';
  const strokeColor = isGreenCard ? 'var(--completed-text)' : 'var(--completed-ring)';
  const textColor = isGreenCard
    ? 'var(--completed-text)'
    : (clamped > 0 && !isPersonal ? 'var(--completed-ring)' : 'var(--primary-text)');
  return `
    <div class="ring-wrap" style="width:${size}px;height:${size}px;">
      <svg viewBox="0 0 ${size} ${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${trackColor}" stroke-width="${strokeW}" />
        ${clamped > 0.005 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}" />` : ''}
      </svg>
      <span class="ring-label ${isPersonal ? 'is-personal' : ''}" style="color:${textColor};">${labelHtml}</span>
    </div>
  `;
}

/**
 * Android-inspired Okudum pill-to-ring morph + curved Bezier flight onto the target calendar cell
 * followed by a crisp arrival ripple pulse on the landed day node.
 */
function launchOkudumFlight(buttonEl, targetDateIso, { isGroup = false, onLanded }) {
  const targetCell = appRoot.querySelector(`[data-cal-iso="${targetDateIso}"]`);
  if (!buttonEl || !targetCell) {
    onLanded();
    return;
  }

  const startRect = buttonEl.getBoundingClientRect();
  const endRect = targetCell.getBoundingClientRect();
  const startX = startRect.left + startRect.width / 2;
  const startY = startRect.top + startRect.height / 2;
  const endX = endRect.left + endRect.width / 2;
  const endY = endRect.top + endRect.height / 2;
  const targetSize = Math.max(36, Math.min(44, endRect.width));
  const dayNum = parseIsoDate(targetDateIso).getDate();

  const styles = getComputedStyle(document.documentElement);
  const accentColor = isGroup
    ? styles.getPropertyValue('--completed-ring').trim() || '#53E182'
    : styles.getPropertyValue('--button-accent').trim() || '#000000';
  const onAccent = isGroup
    ? styles.getPropertyValue('--completed-text').trim() || '#0B421F'
    : styles.getPropertyValue('--on-button-accent').trim() || '#FFFFFF';

  const flyer = document.createElement('div');
  flyer.className = 'okudum-flight-node';
  flyer.style.left = `${startX}px`;
  flyer.style.top = `${startY}px`;
  flyer.style.width = `${startRect.width}px`;
  flyer.style.height = `${startRect.height}px`;
  flyer.style.background = accentColor;
  flyer.style.color = onAccent;
  flyer.innerHTML = `<span class="flight-pill-text">Okudum</span><span class="flight-day-text" style="color:${accentColor};">${dayNum}</span>`;
  document.body.appendChild(flyer);

  buttonEl.style.opacity = '0';
  buttonEl.style.pointerEvents = 'none';

  const morphMs = 260;
  const flightMs = 440;
  const totalMs = morphMs + flightMs;
  const t0 = performance.now();

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeFlight = (t) => 1 - Math.pow(1 - t, 2.4);

  const tick = (now) => {
    const elapsed = now - t0;
    const morphT = Math.min(1, elapsed / morphMs);
    const easedMorph = easeOutCubic(morphT);

    const w = startRect.width + (targetSize - startRect.width) * easedMorph;
    const h = startRect.height + (targetSize - startRect.height) * easedMorph;
    flyer.style.width = `${w}px`;
    flyer.style.height = `${h}px`;

    // Hollow out pill into a thick ring as morph completes
    const borderW = (h / 2) + (4.4 - h / 2) * easedMorph;
    if (easedMorph > 0.12) {
      flyer.style.background = 'transparent';
      flyer.style.boxShadow = `inset 0 0 0 ${Math.max(4.4, borderW).toFixed(1)}px ${accentColor}`;
    }

    const pillTxt = flyer.querySelector('.flight-pill-text');
    const dayTxt = flyer.querySelector('.flight-day-text');
    if (pillTxt) pillTxt.style.opacity = String(Math.max(0, 1 - morphT * 2.6));
    if (dayTxt) dayTxt.style.opacity = isGroup ? '0' : String(Math.max(0, (morphT - 0.45) / 0.55));

    if (elapsed > morphMs * 0.72) {
      const fT = Math.min(1, (elapsed - morphMs * 0.72) / flightMs);
      const ef = easeFlight(fT);
      const arcX = Math.sin(ef * Math.PI) * 18;
      const curX = startX + (endX - startX) * ef + arcX;
      const curY = startY + (endY - startY) * ef;
      const lift = 1 + Math.sin(ef * Math.PI) * 0.12;
      flyer.style.left = `${curX}px`;
      flyer.style.top = `${curY}px`;
      flyer.style.transform = `translate(-50%, -50%) scale(${lift.toFixed(3)})`;
    }

    if (elapsed < totalMs) {
      requestAnimationFrame(tick);
    } else {
      flyer.remove();
      onLanded();
      requestAnimationFrame(() => {
        const landed = appRoot.querySelector(`[data-cal-iso="${targetDateIso}"]`);
        if (landed) {
          landed.classList.add('is-arrival-pulse');
          setTimeout(() => landed.classList.remove('is-arrival-pulse'), 520);
        }
      });
    }
  };
  requestAnimationFrame(tick);
}

// ==================== MUTATIONS ====================
async function togglePersonalCompletion(tracker, dateIso) {
  const existing = state.data.personalCompletions.find(
    (c) => c.trackerId === tracker.id && c.dateIso === dateIso
  );
  const nextCompleted = !existing;
  if (nextCompleted) {
    state.data.personalCompletions.push({
      id: `${tracker.id}_${dateIso}`,
      trackerId: tracker.id,
      dateIso
    });
  } else {
    state.data.personalCompletions = state.data.personalCompletions.filter(
      (c) => !(c.trackerId === tracker.id && c.dateIso === dateIso)
    );
  }
  persistLocal();
  renderApp();
  if (state.cloudUser) {
    await firebaseBridge.setPersonalCompletion(tracker.id, dateIso, nextCompleted);
  }
}

async function toggleGroupCompletion(group, dateIso, forceState = null) {
  const uid = currentUid();
  const key = `${group.id}_${dateIso}`;
  const day = state.data.groupDays[key] || { dateIso, completedUids: [], completedNames: {} };
  const currentlyDone = getGroupCompletedUids(group, dateIso).has(uid);
  const nextDone = forceState !== null ? forceState : !currentlyDone;

  const set = new Set(day.completedUids || []);
  if (nextDone) set.add(uid);
  else set.delete(uid);

  state.data.groupDays[key] = {
    dateIso,
    completedUids: [...set],
    completedNames: { ...(day.completedNames || {}), [uid]: currentDisplayName() }
  };

  if (dateIso === todayIso()) {
    group.memberLastCompletedIso = {
      ...(group.memberLastCompletedIso || {}),
      [uid]: nextDone ? dateIso : ''
    };
  }
  persistLocal();
  renderApp();
  if (state.cloudUser) {
    await firebaseBridge.setGroupDayCompletion(group, dateIso, nextDone);
  }
}

async function createPersonalTracker({ targetAmount, itemName }) {
  const tracker = {
    id: 'per_' + Date.now().toString(36),
    targetAmount: Math.max(1, Number(targetAmount) || 1),
    itemName: itemName.trim(),
    active: true,
    enabled: true,
    startDateIso: todayIso()
  };
  state.data.personalTrackers.push(tracker);
  persistLocal();
  if (state.cloudUser) await firebaseBridge.savePersonalTracker(tracker);
  showToast('Takip oluşturuldu.');
  renderApp();
}

async function createGroupTracker(opts) {
  const group = makeNewGroupPayload({
    ...opts,
    userId: currentUid(),
    displayName: currentDisplayName()
  });
  state.data.groups.push(group);
  persistLocal();
  if (state.cloudUser) await firebaseBridge.saveGroup(group);
  showToast(`${group.title} oluşturuldu.`);
  openDetail('group', group.id);
}

async function swapGroupSlot(group, memberUid, delta, dateIso) {
  const totalSlots = groupEffectiveSlots(group);
  const curEff = groupEffectiveSlotForUser(group, dateIso, memberUid);
  const targetEff = curEff + delta;
  if (targetEff < 1 || targetEff > totalSlots) return;

  // Check if another member occupies targetEff on dateIso
  const otherUid = (group.memberUids || []).find(
    (u) => u !== memberUid && groupEffectiveSlotForUser(group, dateIso, u) === targetEff
  );
  const newPositions = { ...(group.memberPositions || {}) };
  newPositions[memberUid] = groupBasePosFromEffectiveSlot(group, targetEff, dateIso);
  if (otherUid) {
    newPositions[otherUid] = groupBasePosFromEffectiveSlot(group, curEff, dateIso);
  }
  group.memberPositions = newPositions;
  persistLocal();
  renderApp();
  if (state.cloudUser) await firebaseBridge.saveGroup(group);
}

// ==================== NAVIGATION ====================
function openHome() {
  state.route = { screen: 'home', type: null, id: null };
  renderApp();
}

function openDetail(type, id) {
  state.route = { screen: 'detail', type, id };
  state.selectedDateIso = todayIso();
  state.calendarMonthCursor = parseIsoDate(todayIso());
  if (type === 'group' && state.cloudUser) {
    firebaseBridge.observeGroupDay(id, state.selectedDateIso);
  }
  renderApp();
}

// ==================== RENDERING ====================
function renderApp() {
  if (state.route.screen === 'detail') {
    if (state.route.type === 'group') {
      const g = state.data.groups.find((x) => x.id === state.route.id);
      if (g) return renderGroupDetail(g);
    } else if (state.route.type === 'personal') {
      const p = state.data.personalTrackers.find((x) => x.id === state.route.id);
      if (p) return renderPersonalDetail(p);
    }
    state.route = { screen: 'home', type: null, id: null };
  }
  renderHome();
}

function renderHome() {
  const today = todayIso();
  const uid = currentUid();
  const items = getUnifiedHomeItems();

  let listHtml = '';
  if (!items.length) {
    listHtml = `
      <section class="empty-state">
        <div class="empty-icon">${ICONS.book}</div>
        <h2>Henüz takibiniz yok</h2>
        <p>Tek kişilik veya toplu okuma takibi oluşturun ya da hazır Cevşen / Kur'an şablonlarından biriyle hemen başlayın.</p>
        <div class="quick-preset-row">
          <button class="pill-btn pill-btn-primary" id="quick-cevsen-btn">Cevşen Başlat</button>
          <button class="pill-btn pill-btn-soft" id="quick-quran-btn">Kur'an Başlat</button>
          <button class="pill-btn pill-btn-soft" id="quick-custom-btn">Özel Takip</button>
        </div>
      </section>
    `;
  } else {
    listHtml = `<div class="content-stack">`;
    items.forEach(({ kind, id, item }, idx) => {
      if (kind === 'group') {
        const g = item;
        const doneUids = getGroupCompletedUids(g, today);
        const totalSlots = groupEffectiveSlots(g);
        const myDone = doneUids.has(uid);
        const allDone = doneUids.size >= totalSlots && totalSlots > 0;
        const cardIsGreen = myDone || allDone;
        const rangeText = groupTargetTextForDate(g, today, uid);
        const unit = groupDisplayUnit(g);
        const guide = buildGuideForGroup(g, today, uid);
        const badge = myDone
          ? 'Okudum'
          : (totalSlots <= 1 ? 'Tek Kişilik' : (isGroupFlexible(g) ? `${groupTargetDays(g)} Gün` : `${totalSlots} Kişi`));
        const ringLabel = `${doneUids.size}/${totalSlots}`;
        const frac = totalSlots > 0 ? (doneUids.size / totalSlots) : 0;

        listHtml += `
          <article class="tracker-card ${cardIsGreen ? 'is-completed' : ''}" data-open-kind="group" data-open-id="${g.id}">
            ${svgProgressRing(frac, escapeHtml(ringLabel), { isGreenCard: cardIsGreen, size: 56, strokeW: 4.6 })}
            <div class="tracker-body">
              <div class="tracker-head">
                <h3 class="tracker-title">${escapeHtml(groupDisplayTitle(g))}</h3>
                <span class="tracker-badge">${escapeHtml(badge)}</span>
              </div>
              <p class="tracker-sub">${escapeHtml(`${rangeText} ${unit}`)}${totalSlots > 1 ? ` · ${doneUids.size}/${totalSlots} okudu` : ''}</p>
            </div>
            <div class="tracker-actions">
              ${guide ? `<button class="book-shortcut-btn" data-quick-read-group="${g.id}" aria-label="Okumayı aç" title="Okumayı aç">${ICONS.book}</button>` : ''}
              ${items.length > 1 ? `
                <div class="reorder-arrows">
                  ${idx > 0 ? `<button class="mini-arrow-btn" data-move-id="${id}" data-move-dir="-1" aria-label="Yukarı taşı">↑</button>` : ''}
                  ${idx < items.length - 1 ? `<button class="mini-arrow-btn" data-move-id="${id}" data-move-dir="1" aria-label="Aşağı taşı">↓</button>` : ''}
                </div>
              ` : ''}
            </div>
          </article>
        `;
      } else {
        const p = item;
        const doneDates = getPersonalCompletedDates(p.id);
        const doneToday = doneDates.has(today);
        const guide = buildGuideForPersonal(p, doneDates.size);
        const ringInner = doneToday
          ? `<span style="width:22px;height:22px;display:inline-flex;">${ICONS.check}</span>`
          : escapeHtml(String(p.targetAmount));
        listHtml += `
          <article class="tracker-card ${doneToday ? 'is-completed' : ''}" data-open-kind="personal" data-open-id="${p.id}">
            ${svgProgressRing(doneToday ? 1 : 0, ringInner, { isGreenCard: doneToday, isPersonal: true, size: 54, strokeW: 4.5 })}
            <div class="tracker-body">
              <div class="tracker-head">
                <h3 class="tracker-title">${escapeHtml(p.itemName)}</h3>
                <span class="tracker-badge">Şahsi</span>
              </div>
              <p class="tracker-sub">${doneToday ? 'Okudum · ' : ''}Bugün ${escapeHtml(String(p.targetAmount))} ${escapeHtml(p.itemName)}</p>
            </div>
            <div class="tracker-actions">
              ${guide ? `<button class="book-shortcut-btn" data-quick-read-personal="${p.id}" aria-label="Okumayı aç">${ICONS.book}</button>` : ''}
              ${items.length > 1 ? `
                <div class="reorder-arrows">
                  ${idx > 0 ? `<button class="mini-arrow-btn" data-move-id="${id}" data-move-dir="-1" aria-label="Yukarı taşı">↑</button>` : ''}
                  ${idx < items.length - 1 ? `<button class="mini-arrow-btn" data-move-id="${id}" data-move-dir="1" aria-label="Aşağı taşı">↓</button>` : ''}
                </div>
              ` : ''}
            </div>
          </article>
        `;
      }
    });
    listHtml += `</div>`;
  }

  appRoot.innerHTML = `
    <header class="top-bar">
      <div class="top-bar-left">
        <h1 class="app-title">Okudum</h1>
      </div>
      <div class="top-bar-actions">
        <button class="icon-btn-plain" id="open-customizer-btn" aria-label="Görünüm Stüdyosu" title="Görünüm Stüdyosu">${ICONS.palette}</button>
        <button class="icon-btn-plain" id="open-settings-btn" aria-label="Ayarlar" title="Ayarlar">${ICONS.settings}</button>
      </div>
    </header>
    ${listHtml}
    <button class="fab-btn" id="fab-add-btn" aria-label="Yeni takip ekle">${ICONS.plus}</button>
  `;

  appRoot.querySelector('#open-customizer-btn')?.addEventListener('click', () => customizerCtrl.open());
  appRoot.querySelector('#open-settings-btn')?.addEventListener('click', () => openSettingsSheet());
  appRoot.querySelector('#fab-add-btn')?.addEventListener('click', () => openWizardSheet());
  appRoot.querySelector('#quick-cevsen-btn')?.addEventListener('click', () => createGroupTracker(GROUP_PRESETS[0]));
  appRoot.querySelector('#quick-quran-btn')?.addEventListener('click', () => createGroupTracker(GROUP_PRESETS[1]));
  appRoot.querySelector('#quick-custom-btn')?.addEventListener('click', () => openWizardSheet());

  appRoot.querySelectorAll('[data-open-id]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openDetail(card.getAttribute('data-open-kind'), card.getAttribute('data-open-id'));
    });
  });

  appRoot.querySelectorAll('[data-quick-read-group]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const g = state.data.groups.find((x) => x.id === btn.getAttribute('data-quick-read-group'));
      if (!g) return;
      const guide = buildGuideForGroup(g, today, uid);
      if (!guide) return;
      readerCtrl.open({
        guide,
        isCompleted: getGroupCompletedUids(g, today).has(uid),
        isDarkApp: resolveIsDark(state.customization),
        onMarkCompleted: () => toggleGroupCompletion(g, today, true)
      });
    });
  });

  appRoot.querySelectorAll('[data-quick-read-personal]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const p = state.data.personalTrackers.find((x) => x.id === btn.getAttribute('data-quick-read-personal'));
      if (!p) return;
      const doneDates = getPersonalCompletedDates(p.id);
      const guide = buildGuideForPersonal(p, doneDates.size);
      if (!guide) return;
      readerCtrl.open({
        guide,
        isCompleted: doneDates.has(today),
        isDarkApp: resolveIsDark(state.customization),
        onMarkCompleted: () => { if (!doneDates.has(today)) togglePersonalCompletion(p, today); }
      });
    });
  });

  appRoot.querySelectorAll('[data-move-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      moveHomeItem(btn.getAttribute('data-move-id'), Number(btn.getAttribute('data-move-dir')));
    });
  });
}

function renderCalendarCard(dayCompletionRatioFn, { isGroup = true, startDateIso = null } = {}) {
  const sel = state.selectedDateIso;
  const today = todayIso();
  const cursor = state.calendarMonthCursor;
  const monthLabel = `${MONTHS_TR[cursor.getMonth()]} ${cursor.getFullYear()}`;

  let cellsHtml = '';
  if (state.calendarExpanded) {
    const cells = getMonthGridDates(cursor.getFullYear(), cursor.getMonth());
    cellsHtml = cells.map(({ iso, day, inMonth }) =>
      renderDayCell(iso, day, inMonth, sel, today, dayCompletionRatioFn(iso), { isGroup, startDateIso })
    ).join('');
  } else {
    const week = getWeekDates(sel);
    cellsHtml = week.map((iso) => {
      const d = parseIsoDate(iso);
      return renderDayCell(iso, d.getDate(), true, sel, today, dayCompletionRatioFn(iso), { isGroup, startDateIso });
    }).join('');
  }

  return `
    <div class="detail-sticky-zone">
      <div class="calendar-card" id="cal-card-surface">
        <div class="cal-header">
          <button class="cal-nav-arrow" id="cal-prev-btn" aria-label="Önceki">‹</button>
          <button class="cal-month-btn" id="cal-toggle-header" aria-label="Takvimi aç/kapat">${monthLabel}</button>
          <button class="cal-nav-arrow" id="cal-next-btn" aria-label="Sonraki">›</button>
        </div>
        <div class="cal-weekdays">
          ${WEEKDAY_INITIALS_TR.map((w, i) => `<span class="${i >= 5 ? 'is-weekend' : ''}">${w}</span>`).join('')}
        </div>
        <div class="cal-grid">${cellsHtml}</div>
        <button class="cal-drag-handle-btn" id="cal-toggle-mode" aria-label="Takvim görünümünü değiştir">
          <span class="cal-drag-pill"></span>
        </button>
      </div>
      <div class="progressive-blur-skirt" aria-hidden="true">
        <div class="progressive-blur-layer l1"></div>
        <div class="progressive-blur-layer l2"></div>
        <div class="progressive-blur-layer l3"></div>
      </div>
    </div>
  `;
}

function renderDayCell(iso, dayNum, inMonth, selectedIso, today, ratio, { isGroup = true, startDateIso = null } = {}) {
  const isSelected = iso === selectedIso;
  const isToday = iso === today;
  const isFuture = iso > today;
  const isPast = iso < today;
  const clamped = isFuture ? 0 : Math.min(1, Math.max(0, ratio));
  const isFull = clamped >= 0.99;
  const isMissedPersonal = !isGroup && isPast && !isFull && (!startDateIso || iso >= startDateIso);

  const size = 38;
  const strokeW = isGroup ? 4.4 : 4.0;
  const r = (size - strokeW) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - clamped);

  let ringHtml = '';
  if (isGroup) {
    const isActiveDay = !startDateIso || iso >= startDateIso;
    const showBase = isToday || isSelected || (!isFuture && isActiveDay) || clamped > 0.01;
    const baseOpacity = isSelected ? 0.24 : (isFuture ? 0.20 : 0.34);
    ringHtml = `
      <span class="cal-day-ring">
        <svg viewBox="0 0 ${size} ${size}">
          ${showBase ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--muted-text)" stroke-opacity="${baseOpacity}" stroke-width="${strokeW}" />` : ''}
          ${clamped > 0.005 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--completed-ring)" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}" />` : ''}
        </svg>
      </span>
    `;
  } else {
    if (isFull) {
      ringHtml = `
        <span class="cal-day-ring">
          <svg viewBox="0 0 ${size} ${size}">
            <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--primary-text)" stroke-width="${strokeW}" />
          </svg>
        </span>
      `;
    } else if (isMissedPersonal) {
      ringHtml = `<span class="cal-missed-x">${ICONS.close}</span>`;
    } else if (isToday) {
      ringHtml = `
        <span class="cal-day-ring">
          <svg viewBox="0 0 ${size} ${size}">
            <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--muted-text)" stroke-opacity="0.40" stroke-width="${strokeW}" />
          </svg>
        </span>
      `;
    }
  }

  const classes = [
    'cal-day-btn',
    isSelected ? 'is-selected' : '',
    isToday ? 'is-today' : '',
    isFuture ? 'is-future' : '',
    !inMonth ? 'is-outside' : '',
    clamped > 0.01 ? 'has-progress' : '',
    isGroup && isFull ? 'is-full' : ''
  ].filter(Boolean).join(' ');

  return `
    <button class="${classes}" data-cal-iso="${iso}">
      ${ringHtml}
      ${isMissedPersonal ? '' : `<span>${dayNum}</span>`}
    </button>
  `;
}

function wireCalendarEvents(groupOrNull) {
  appRoot.querySelector('#cal-prev-btn')?.addEventListener('click', () => {
    if (state.calendarExpanded) {
      state.calendarMonthCursor = new Date(state.calendarMonthCursor.getFullYear(), state.calendarMonthCursor.getMonth() - 1, 1);
    } else {
      state.selectedDateIso = addDaysIso(state.selectedDateIso, -7);
      state.calendarMonthCursor = parseIsoDate(state.selectedDateIso);
    }
    if (groupOrNull && state.cloudUser) firebaseBridge.observeGroupDay(groupOrNull.id, state.selectedDateIso);
    renderApp();
  });
  appRoot.querySelector('#cal-next-btn')?.addEventListener('click', () => {
    if (state.calendarExpanded) {
      state.calendarMonthCursor = new Date(state.calendarMonthCursor.getFullYear(), state.calendarMonthCursor.getMonth() + 1, 1);
    } else {
      state.selectedDateIso = addDaysIso(state.selectedDateIso, 7);
      state.calendarMonthCursor = parseIsoDate(state.selectedDateIso);
    }
    if (groupOrNull && state.cloudUser) firebaseBridge.observeGroupDay(groupOrNull.id, state.selectedDateIso);
    renderApp();
  });
  const toggleCal = () => {
    state.calendarExpanded = !state.calendarExpanded;
    renderApp();
  };
  appRoot.querySelector('#cal-toggle-mode')?.addEventListener('click', toggleCal);
  appRoot.querySelector('#cal-toggle-header')?.addEventListener('click', toggleCal);

  // Touch vertical swipe on calendar card to expand/collapse (matching Android drag gesture)
  const calSurface = appRoot.querySelector('#cal-card-surface');
  if (calSurface) {
    let startY = null;
    calSurface.addEventListener('touchstart', (e) => {
      startY = e.touches[0]?.clientY ?? null;
    }, { passive: true });
    calSurface.addEventListener('touchend', (e) => {
      if (startY == null) return;
      const endY = e.changedTouches[0]?.clientY ?? startY;
      const dy = endY - startY;
      startY = null;
      if (!state.calendarExpanded && dy > 28) {
        state.calendarExpanded = true;
        renderApp();
      } else if (state.calendarExpanded && dy < -28) {
        state.calendarExpanded = false;
        renderApp();
      }
    }, { passive: true });
  }

  appRoot.querySelectorAll('[data-cal-iso]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedDateIso = btn.getAttribute('data-cal-iso');
      state.calendarMonthCursor = parseIsoDate(state.selectedDateIso);
      if (groupOrNull && state.cloudUser) firebaseBridge.observeGroupDay(groupOrNull.id, state.selectedDateIso);
      renderApp();
    });
  });
}

function renderGroupDetail(group) {
  const uid = currentUid();
  const selIso = state.selectedDateIso;
  const today = todayIso();
  const totalSlots = groupEffectiveSlots(group);
  const doneUids = getGroupCompletedUids(group, selIso);
  const myDone = doneUids.has(uid);
  const myRange = groupTargetTextForDate(group, selIso, uid);
  const unit = groupDisplayUnit(group);
  const guide = buildGuideForGroup(group, selIso, uid);
  const isPast = selIso < today;
  const minimalRange = unit ? `${myRange} ${unit}` : myRange;

  // Build ordered slots 1..totalSlots
  const slotOwnerMap = new Map();
  (group.memberUids || []).forEach((mUid) => {
    const effSlot = groupEffectiveSlotForBase(group, groupPositionForUser(group, mUid), selIso);
    if (!slotOwnerMap.has(effSlot)) slotOwnerMap.set(effSlot, mUid);
  });

  let rosterHtml = '';
  for (let slot = 1; slot <= totalSlots; slot++) {
    const mUid = slotOwnerMap.get(slot) || null;
    const isMe = mUid === uid;
    const isDone = mUid ? doneUids.has(mUid) : false;
    const isMissed = Boolean(mUid && !isDone && isPast);
    const rawName = mUid
      ? ((group.memberNames && group.memberNames[mUid]) || 'Okuyucu')
      : `${slot}. Kişi`;
    const displayName = isMe ? `${rawName} (Sen)` : rawName;
    const slotRange = groupTargetTextForSlot(group, selIso, slot);

    const badgeInner = isDone
      ? `<span style="width:20px;height:20px;display:inline-flex;">${ICONS.check}</span>`
      : (isMissed
          ? `<span style="width:18px;height:18px;display:inline-flex;">${ICONS.close}</span>`
          : String(slot));

    rosterHtml += `
      <div class="member-card ${isDone ? 'is-done' : (isMissed ? 'is-missed' : (!mUid ? 'is-empty' : ''))}">
        <div class="member-slot-badge">${badgeInner}</div>
        <div class="member-info">
          <div class="member-name">${escapeHtml(displayName)}</div>
          <div class="member-range">${escapeHtml(`${slotRange} ${unit}`)}</div>
        </div>
        ${mUid && totalSlots > 1 ? `
          <div class="reorder-arrows">
            ${slot > 1 ? `<button class="mini-arrow-btn" data-slot-uid="${mUid}" data-slot-dir="-1" aria-label="Sırayı yukarı al">↑</button>` : ''}
            ${slot < totalSlots ? `<button class="mini-arrow-btn" data-slot-uid="${mUid}" data-slot-dir="1" aria-label="Sırayı aşağı al">↓</button>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  appRoot.innerHTML = `
    <header class="top-bar is-detail">
      <div class="top-bar-left">
        <button class="icon-btn-plain" id="detail-back-btn" aria-label="Listeye dön">${ICONS.back}</button>
        <div class="top-bar-title-group">
          <h1 class="app-title is-detail-group">${escapeHtml(groupDisplayTitle(group))}</h1>
        </div>
      </div>
      <div class="top-bar-actions">
        <button class="icon-btn-plain" id="group-share-btn" aria-label="Davet paylaş" title="Davet Bağlantısı">${ICONS.share}</button>
        <button class="icon-btn-plain" id="group-edit-btn" aria-label="Grubu düzenle" title="Düzenle">${ICONS.edit}</button>
        <button class="icon-btn-plain" id="group-delete-btn" aria-label="Grubu sil" title="Sil">${ICONS.trash}</button>
      </div>
    </header>

    <div class="assignment-strip">
      <div class="assignment-pill ${myDone ? 'is-done' : ''}">
        <span class="assignment-pill-range">${escapeHtml(minimalRange)}</span>
        <span class="assignment-pill-dot">·</span>
        <span class="assignment-pill-count ${doneUids.size > 0 && !myDone ? 'has-progress' : ''}">${doneUids.size}/${totalSlots}</span>
      </div>
      ${guide ? `
        <button class="assignment-guide-btn" id="open-guide-btn">
          ${ICONS.book}
          <span>${guide.kind === 'CEVSEN' ? 'Cevşen Oku' : "Kur'an Rehberi"}</span>
        </button>
      ` : ''}
    </div>

    ${renderCalendarCard((iso) => getGroupCompletedUids(group, iso).size / Math.max(1, totalSlots), { isGroup: true, startDateIso: group.startDateIso })}

    <div class="content-stack" style="padding-top:12px;">
      ${rosterHtml}
    </div>

    <div class="bottom-action-bar">
      <div class="bottom-action-inner">
        <button class="okudum-cta-btn ${myDone ? 'is-done' : ''}" id="toggle-okudum-btn">
          ${myDone ? `<span style="width:20px;height:20px;display:inline-flex;">${ICONS.check}</span><span>Okudum</span>` : 'Okudum'}
        </button>
      </div>
    </div>
  `;

  appRoot.querySelector('#detail-back-btn')?.addEventListener('click', openHome);
  wireCalendarEvents(group);

  appRoot.querySelector('#open-guide-btn')?.addEventListener('click', () => {
    if (!guide) return;
    readerCtrl.open({
      guide,
      isCompleted: myDone,
      isDarkApp: resolveIsDark(state.customization),
      onMarkCompleted: () => toggleGroupCompletion(group, selIso, true)
    });
  });

  appRoot.querySelector('#toggle-okudum-btn')?.addEventListener('click', (e) => {
    if (myDone) {
      toggleGroupCompletion(group, selIso, false);
    } else {
      launchOkudumFlight(e.currentTarget, selIso, {
        isGroup: true,
        onLanded: () => toggleGroupCompletion(group, selIso, true)
      });
    }
  });

  appRoot.querySelector('#group-share-btn')?.addEventListener('click', async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?join=${group.inviteCode}`;
    const msg = `${groupDisplayTitle(group)} okuma grubumuza katıl!\nDavet Kodu: ${group.inviteCode}\n${shareUrl}`;
    if (navigator.share) {
      try { await navigator.share({ title: groupDisplayTitle(group), text: msg }); return; } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Davet kodu kopyalandı: ${group.inviteCode}`);
    } catch (_) {
      showToast(`Davet Kodu: ${group.inviteCode}`);
    }
  });

  appRoot.querySelector('#group-edit-btn')?.addEventListener('click', () => openGroupEditSheet(group));
  appRoot.querySelector('#group-delete-btn')?.addEventListener('click', async () => {
    if (!confirm(`"${groupDisplayTitle(group)}" grubunu silmek istediğinize emin misiniz?`)) return;
    state.data.groups = state.data.groups.filter((x) => x.id !== group.id);
    persistLocal();
    if (state.cloudUser) await firebaseBridge.deleteGroup(group.id);
    showToast('Grup silindi.');
    openHome();
  });

  appRoot.querySelectorAll('[data-slot-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      swapGroupSlot(group, btn.getAttribute('data-slot-uid'), Number(btn.getAttribute('data-slot-dir')), selIso);
    });
  });
}

function renderPersonalDetail(tracker) {
  const selIso = state.selectedDateIso;
  const today = todayIso();
  const doneDates = getPersonalCompletedDates(tracker.id);
  const doneOnDate = doneDates.has(selIso);
  const guide = buildGuideForPersonal(tracker, doneDates.size);
  const detailTitle = formatTrackerDetailTitle(tracker.itemName);

  // Count completed days in currently displayed month
  const curYear = state.calendarMonthCursor.getFullYear();
  const curMonth = String(state.calendarMonthCursor.getMonth() + 1).padStart(2, '0');
  const monthPrefix = `${curYear}-${curMonth}-`;
  const monthlyCount = [...doneDates].filter((d) => d.startsWith(monthPrefix)).length;

  // Compute recent missed past days
  const missedDays = [];
  const startIso = tracker.startDateIso || today;
  for (let i = 1; i <= 14; i++) {
    const dIso = addDaysIso(today, -i);
    if (dIso < startIso) break;
    if (!doneDates.has(dIso)) missedDays.push(dIso);
  }

  appRoot.innerHTML = `
    <header class="top-bar is-personal-detail">
      <button class="icon-btn-plain" id="detail-back-btn" aria-label="Listeye dön">${ICONS.back}</button>
      <h1 class="app-title is-detail-personal">${escapeHtml(detailTitle)}</h1>
      <div class="top-bar-actions">
        <button class="icon-btn-plain" id="personal-delete-btn" aria-label="Takibi sil">${ICONS.trash}</button>
      </div>
    </header>

    ${renderCalendarCard((iso) => (doneDates.has(iso) ? 1 : 0), { isGroup: false, startDateIso: startIso })}

    <section class="personal-centerpiece ${missedDays.length ? 'has-missed' : ''}">
      <div class="open-book-emblem" style="opacity:${doneOnDate ? '0.92' : '1'};">${ICONS.book}</div>

      ${doneOnDate ? `
        <p class="personal-done-msg">Bugün ${escapeHtml(String(tracker.targetAmount))} ${escapeHtml(tracker.itemName)} okudun</p>
      ` : `
        <div class="personal-target-row">
          <span class="personal-target-num">${escapeHtml(String(tracker.targetAmount))}</span>
          <span class="personal-target-name">${escapeHtml(tracker.itemName)}</span>
        </div>
      `}

      ${monthlyCount > 0 ? `<p class="personal-monthly-summary">Bu ay ${monthlyCount} gün okudun</p>` : ''}

      ${guide ? `
        <button class="personal-guide-pill" id="open-guide-btn">
          ${ICONS.book}
          <span>${guide.kind === 'CEVSEN' ? 'Cevşen Oku' : "Kur'an Rehberi"} · ${escapeHtml(guide.headline)}</span>
        </button>
      ` : ''}

      ${missedDays.length ? `
        <div class="content-stack" style="width:100%;padding:16px 0 0;">
          <div class="section-kicker">OKUNMAYAN GÜNLER</div>
          ${missedDays.map((dIso) => `
            <div class="member-card is-missed">
              <div class="member-info" style="text-align:left;">
                <div class="member-name">${formatFriendlyDate(dIso)}</div>
                <div class="member-range">${escapeHtml(String(tracker.targetAmount))} ${escapeHtml(tracker.itemName)}</div>
              </div>
              <button class="pill-btn pill-btn-primary" data-mark-missed="${dIso}" style="min-height:38px;padding:0 14px;font-size:12px;">Okudum</button>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </section>

    <div class="bottom-action-bar">
      <div class="bottom-action-inner">
        <button class="okudum-cta-btn ${doneOnDate ? 'is-done' : ''}" id="toggle-okudum-btn">
          ${doneOnDate ? `<span style="width:20px;height:20px;display:inline-flex;">${ICONS.check}</span><span>Okudum</span>` : 'Okudum'}
        </button>
      </div>
    </div>
  `;

  appRoot.querySelector('#detail-back-btn')?.addEventListener('click', openHome);
  wireCalendarEvents(null);

  appRoot.querySelector('#open-guide-btn')?.addEventListener('click', () => {
    if (!guide) return;
    readerCtrl.open({
      guide,
      isCompleted: doneOnDate,
      isDarkApp: resolveIsDark(state.customization),
      onMarkCompleted: () => { if (!doneOnDate) togglePersonalCompletion(tracker, selIso); }
    });
  });

  appRoot.querySelector('#toggle-okudum-btn')?.addEventListener('click', (e) => {
    if (doneOnDate) {
      togglePersonalCompletion(tracker, selIso);
    } else {
      launchOkudumFlight(e.currentTarget, selIso, {
        isGroup: false,
        onLanded: () => togglePersonalCompletion(tracker, selIso)
      });
    }
  });

  appRoot.querySelectorAll('[data-mark-missed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      togglePersonalCompletion(tracker, btn.getAttribute('data-mark-missed'));
    });
  });

  appRoot.querySelector('#personal-delete-btn')?.addEventListener('click', async () => {
    if (!confirm(`"${tracker.itemName}" takibini silmek istediğinize emin misiniz?`)) return;
    state.data.personalTrackers = state.data.personalTrackers.filter((x) => x.id !== tracker.id);
    persistLocal();
    if (state.cloudUser) await firebaseBridge.deletePersonalTracker(tracker.id);
    showToast('Takip silindi.');
    openHome();
  });
}

// ==================== SHEETS (WIZARD, EDIT, SETTINGS) ====================
function closeSheet() {
  sheetRoot.classList.add('hidden');
  sheetRoot.innerHTML = '';
}

function openWizardSheet(initialMode = 'choose') {
  let mode = initialMode;
  let flex = false;

  const draw = () => {
    sheetRoot.classList.remove('hidden');
    let inner = '';
    if (mode === 'choose') {
      inner = `
        <div class="sheet-header">
          <h2>Yeni Takip</h2>
          <button class="icon-btn" id="sheet-x">✕</button>
        </div>
        <button class="choice-card" data-wiz="personal">
          <div>
            <div class="choice-title">Tek Kişilik Takip</div>
            <div class="choice-desc">Kendi günlük okuma hedefini takip et</div>
          </div>
          <span>›</span>
        </button>
        <button class="choice-card" data-wiz="group">
          <div>
            <div class="choice-title">Toplu Takip</div>
            <div class="choice-desc">Birden fazla kişiyle ortak okuma grubu kur</div>
          </div>
          <span>›</span>
        </button>
        <button class="choice-card" data-wiz="join">
          <div>
            <div class="choice-title">Davet Bağlantısı / Koduyla Katıl</div>
            <div class="choice-desc">Canlı bir okuma grubuna katıl</div>
          </div>
          <span>›</span>
        </button>
        <div class="field-label" style="margin-top:4px;">HAZIR TAKİPLER</div>
        <div style="display:flex;gap:8px;">
          <button class="pill-btn pill-btn-soft" id="wiz-preset-cevsen" style="flex:1;">Cevşen (100 Bâb)</button>
          <button class="pill-btn pill-btn-soft" id="wiz-preset-quran" style="flex:1;">Kur'an (30 Cüz)</button>
        </div>
      `;
    } else if (mode === 'personal') {
      inner = `
        <div class="sheet-header">
          <h2>Tek Kişilik Takip</h2>
          <button class="icon-btn" id="sheet-x">✕</button>
        </div>
        <div class="field-group">
          <label class="field-label">Ne okunacak?</label>
          <input class="text-input" id="wiz-p-item" placeholder="Örn: sayfa kitap, Bâb Cevşen, Cüz" />
        </div>
        <div class="field-group">
          <label class="field-label">Günlük Hedef</label>
          <input class="text-input" id="wiz-p-amount" type="number" min="1" value="25" />
        </div>
        <div style="display:flex;gap:8px;">
          <button class="pill-btn pill-btn-soft" id="wiz-back">Geri</button>
          <button class="pill-btn pill-btn-primary" id="wiz-p-save" style="flex:1;">Takibi Oluştur</button>
        </div>
      `;
    } else if (mode === 'group') {
      inner = `
        <div class="sheet-header">
          <h2>Toplu Takip</h2>
          <button class="icon-btn" id="sheet-x">✕</button>
        </div>
        <div class="segment-row">
          <button class="segment-btn ${!flex ? 'is-active' : ''}" id="wiz-fixed-btn">Sabit Mod</button>
          <button class="segment-btn ${flex ? 'is-active' : ''}" id="wiz-flex-btn">Esnek Mod</button>
        </div>
        <div class="field-group">
          <label class="field-label">Grup Başlığı</label>
          <input class="text-input" id="wiz-g-title" value="Cevşen" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="field-group">
            <label class="field-label">Parça İsmi</label>
            <input class="text-input" id="wiz-g-unit" value="Bâb" />
          </div>
          <div class="field-group">
            <label class="field-label">Toplam Parça</label>
            <input class="text-input" id="wiz-g-total" type="number" min="1" value="100" />
          </div>
        </div>
        ${flex ? `
          <div class="field-group">
            <label class="field-label">Bitiş Süresi (Gün)</label>
            <input class="text-input" id="wiz-g-days" type="number" min="1" value="10" />
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="field-group">
              <label class="field-label">Kişi Sayısı</label>
              <input class="text-input" id="wiz-g-count" type="number" min="1" value="10" />
            </div>
            <div class="field-group">
              <label class="field-label">Günlük Parça</label>
              <input class="text-input" id="wiz-g-quota" type="number" min="1" value="10" />
            </div>
          </div>
        `}
        <div style="display:flex;gap:8px;">
          <button class="pill-btn pill-btn-soft" id="wiz-back">Geri</button>
          <button class="pill-btn pill-btn-primary" id="wiz-g-save" style="flex:1;">Grup Oluştur</button>
        </div>
      `;
    } else if (mode === 'join') {
      inner = `
        <div class="sheet-header">
          <h2>Gruba Katıl</h2>
          <button class="icon-btn" id="sheet-x">✕</button>
        </div>
        <div class="field-group">
          <label class="field-label">Davet Kodu veya Bağlantısı</label>
          <input class="text-input" id="wiz-join-input" placeholder="Örn: K7M4P2 veya davet linki" />
        </div>
        <p class="sheet-sub" style="margin-top:0;">Canlı gruplara katılmak için Ayarlar → Bulut Senkronizasyonu üzerinden Google ile giriş yapmış olmanız gerekir.</p>
        <div style="display:flex;gap:8px;">
          <button class="pill-btn pill-btn-soft" id="wiz-back">Geri</button>
          <button class="pill-btn pill-btn-primary" id="wiz-join-submit" style="flex:1;">Katıl</button>
        </div>
      `;
    }

    sheetRoot.innerHTML = `<div class="sheet-panel"><div class="sheet-handle"></div>${inner}</div>`;
    sheetRoot.onclick = (e) => { if (e.target === sheetRoot) closeSheet(); };
    sheetRoot.querySelector('#sheet-x')?.addEventListener('click', closeSheet);
    sheetRoot.querySelector('#wiz-back')?.addEventListener('click', () => { mode = 'choose'; draw(); });
    sheetRoot.querySelectorAll('[data-wiz]').forEach((b) => {
      b.addEventListener('click', () => { mode = b.getAttribute('data-wiz'); draw(); });
    });
    sheetRoot.querySelector('#wiz-preset-cevsen')?.addEventListener('click', () => { closeSheet(); createGroupTracker(GROUP_PRESETS[0]); });
    sheetRoot.querySelector('#wiz-preset-quran')?.addEventListener('click', () => { closeSheet(); createGroupTracker(GROUP_PRESETS[1]); });
    sheetRoot.querySelector('#wiz-fixed-btn')?.addEventListener('click', () => { flex = false; draw(); });
    sheetRoot.querySelector('#wiz-flex-btn')?.addEventListener('click', () => { flex = true; draw(); });
    sheetRoot.querySelector('#wiz-p-save')?.addEventListener('click', () => {
      const itemName = sheetRoot.querySelector('#wiz-p-item').value.trim();
      const targetAmount = Number(sheetRoot.querySelector('#wiz-p-amount').value) || 1;
      if (!itemName) return showToast('Lütfen okunacak şeyi yazın.');
      closeSheet();
      createPersonalTracker({ targetAmount, itemName });
    });
    sheetRoot.querySelector('#wiz-g-save')?.addEventListener('click', () => {
      const title = sheetRoot.querySelector('#wiz-g-title').value.trim();
      const unitName = sheetRoot.querySelector('#wiz-g-unit').value.trim() || 'Parça';
      const totalParts = Number(sheetRoot.querySelector('#wiz-g-total').value) || 100;
      const participantCount = flex ? 1 : (Number(sheetRoot.querySelector('#wiz-g-count')?.value) || 1);
      const dailyQuota = flex ? 1 : (Number(sheetRoot.querySelector('#wiz-g-quota')?.value) || 1);
      const targetDays = flex ? (Number(sheetRoot.querySelector('#wiz-g-days')?.value) || 1) : 1;
      if (!title) return showToast('Lütfen grup başlığını yazın.');
      closeSheet();
      createGroupTracker({ title, unitName, totalParts, participantCount, dailyQuota, isFlexibleMode: flex, targetDays });
    });
    sheetRoot.querySelector('#wiz-join-submit')?.addEventListener('click', async () => {
      const code = extractInviteCode(sheetRoot.querySelector('#wiz-join-input').value);
      if (!code) return showToast('Geçerli bir davet kodu girin.');
      try {
        const gid = await firebaseBridge.joinGroupByCode(code);
        closeSheet();
        showToast('Gruba katıldınız!');
        openDetail('group', gid);
      } catch (err) {
        showToast(err.message || 'Gruba katılınamadı.');
      }
    });
  };
  draw();
}

function openGroupEditSheet(group) {
  sheetRoot.classList.remove('hidden');
  sheetRoot.innerHTML = `
    <div class="sheet-panel">
      <div class="sheet-handle"></div>
      <div class="sheet-header">
        <h2>Grubu Düzenle</h2>
        <button class="icon-btn" id="sheet-x">✕</button>
      </div>
      <div class="field-group">
        <label class="field-label">Grup Başlığı</label>
        <input class="text-input" id="ed-title" value="${escapeHtml(groupDisplayTitle(group))}" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="field-group">
          <label class="field-label">Parça İsmi</label>
          <input class="text-input" id="ed-unit" value="${escapeHtml(groupDisplayUnit(group))}" />
        </div>
        <div class="field-group">
          <label class="field-label">Toplam Parça</label>
          <input class="text-input" id="ed-total" type="number" min="1" value="${group.totalParts}" />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="field-group">
          <label class="field-label">Kişi Sayısı</label>
          <input class="text-input" id="ed-count" type="number" min="1" value="${group.participantCount}" />
        </div>
        <div class="field-group">
          <label class="field-label">Günlük Parça</label>
          <input class="text-input" id="ed-quota" type="number" min="1" value="${group.dailyQuota}" />
        </div>
      </div>
      <button class="pill-btn pill-btn-primary" id="ed-save">Kaydet</button>
    </div>
  `;
  sheetRoot.onclick = (e) => { if (e.target === sheetRoot) closeSheet(); };
  sheetRoot.querySelector('#sheet-x')?.addEventListener('click', closeSheet);
  sheetRoot.querySelector('#ed-save')?.addEventListener('click', async () => {
    group.title = sheetRoot.querySelector('#ed-title').value.trim() || group.title;
    group.unitName = sheetRoot.querySelector('#ed-unit').value.trim() || group.unitName;
    group.totalParts = Math.max(1, Number(sheetRoot.querySelector('#ed-total').value) || group.totalParts);
    group.participantCount = Math.max(1, Number(sheetRoot.querySelector('#ed-count').value) || group.participantCount);
    group.dailyQuota = Math.max(1, Number(sheetRoot.querySelector('#ed-quota').value) || group.dailyQuota);
    persistLocal();
    if (state.cloudUser) await firebaseBridge.saveGroup(group);
    closeSheet();
    showToast('Grup güncellendi.');
    renderApp();
  });
}

function openSettingsSheet() {
  const draw = () => {
    const cfg = state.customization;
    const fbCfg = loadFirebaseConfig();
    sheetRoot.classList.remove('hidden');
    sheetRoot.innerHTML = `
      <div class="sheet-panel">
        <div class="sheet-handle"></div>
        <div class="sheet-header">
          <h2>Ayarlar</h2>
          <button class="icon-btn" id="sheet-x">✕</button>
        </div>

        <div class="field-label">TEMA MODU</div>
        <div class="segment-row">
          <button class="segment-btn ${cfg.themeMode === 'SYSTEM' ? 'is-active' : ''}" data-theme-mode="SYSTEM">Sistem</button>
          <button class="segment-btn ${cfg.themeMode === 'LIGHT' ? 'is-active' : ''}" data-theme-mode="LIGHT">Açık</button>
          <button class="segment-btn ${cfg.themeMode === 'DARK' ? 'is-active' : ''}" data-theme-mode="DARK">Koyu</button>
        </div>

        <div class="toggle-row" id="set-grad-toggle">
          <div>
            <div class="choice-title">Gradyen Arkaplan</div>
            <div class="choice-desc">Açıkta pembe, koyuda gece mavisi gradyen</div>
          </div>
          <div class="switch-track ${cfg.gradientEnabled ? 'is-on' : ''}"><div class="switch-thumb"></div></div>
        </div>

        <button class="choice-card" id="set-open-studio">
          <div>
            <div class="choice-title">Canlı Görünüm Stüdyosu</div>
            <div class="choice-desc">Renkler, kutu boyutları, köşeler ve takvim blur ayarı</div>
          </div>
          <span>›</span>
        </button>

        <div class="field-group">
          <label class="field-label">OKUYUCU ADI (MİSAFİR MODU)</label>
          <input class="text-input" id="set-display-name" value="${escapeHtml(state.data.displayName || 'Okuyucu')}" />
        </div>

        <div class="field-label">BULUT SENKRONİZASYONU (ANDROID İLE EŞLEŞTİRME)</div>
        ${state.cloudUser ? `
          <div class="toggle-row" style="cursor:default;">
            <div>
              <div class="choice-title">${escapeHtml(state.cloudUser.displayName || state.cloudUser.email)}</div>
              <div class="choice-desc">Android uygulamasıyla canlı Firestore bağlı</div>
            </div>
            <button class="pill-btn pill-btn-danger" id="fb-signout-btn" style="min-height:36px;padding:0 12px;font-size:12px;">Çıkış</button>
          </div>
        ` : `
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${fbCfg ? `<button class="pill-btn pill-btn-primary" id="fb-signin-btn" style="flex:1;">Google ile Giriş Yap</button>` : ''}
          </div>
        `}
      </div>
    `;

    sheetRoot.onclick = (e) => { if (e.target === sheetRoot) closeSheet(); };
    sheetRoot.querySelector('#sheet-x')?.addEventListener('click', closeSheet);
    sheetRoot.querySelectorAll('[data-theme-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        state.customization.themeMode = b.getAttribute('data-theme-mode');
        saveCustomization(state.customization);
        applyCustomizationToDom(state.customization);
        draw();
      });
    });
    sheetRoot.querySelector('#set-grad-toggle')?.addEventListener('click', () => {
      state.customization.gradientEnabled = !state.customization.gradientEnabled;
      saveCustomization(state.customization);
      applyCustomizationToDom(state.customization);
      draw();
    });
    sheetRoot.querySelector('#set-open-studio')?.addEventListener('click', () => {
      closeSheet();
      customizerCtrl.open();
    });
    sheetRoot.querySelector('#set-display-name')?.addEventListener('change', (e) => {
      state.data.displayName = e.target.value.trim() || 'Okuyucu';
      persistLocal();
      renderApp();
    });
    sheetRoot.querySelector('#fb-signin-btn')?.addEventListener('click', async () => {
      try {
        const mode = await firebaseBridge.signInWithGoogle();
        if (mode !== 'redirect') closeSheet();
      } catch (err) {
        showToast(err.message || 'Giriş yapılamadı.');
      }
    });
    sheetRoot.querySelector('#fb-signout-btn')?.addEventListener('click', async () => {
      await firebaseBridge.signOut();
      draw();
    });
  };
  draw();
}

// ==================== BOOT ====================
applyCustomizationToDom(state.customization);
renderApp();

// Initialize Firebase Web Sync if configured
firebaseBridge.init();

// Handle shared ?join=CODE invite link automatically
const urlJoinCode = extractInviteCode(window.location.search || window.location.hash);
if (urlJoinCode) {
  openWizardSheet('join');
  setTimeout(() => {
    const inp = sheetRoot.querySelector('#wiz-join-input');
    if (inp) inp.value = urlJoinCode;
  }, 60);
}

// Register PWA Service Worker
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
