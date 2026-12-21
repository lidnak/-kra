/**
 * Okudum Web — Minimalist Full-screen Cevşen-ül Kebir Reader (100 Bâbs + Closing Dua,
 * full-screen separate swipeable Bâb cards with smooth blur-fade transition,
 * single crisp computer Arabic font, 4 Paper Textures, Solid & Pure Black & Custom Colors,
 * Arabic "ب" Text-Modes Sheet, and floating bottom Okudum pill with seamless scroll dissolve) + Kur'an Guide.
 */
import { loadCevsenSettings, saveCevsenSettings } from './storage.js';

export const CEVSEN_BACKGROUNDS = [
  { id: 'PAPER_PARCHMENT', label: 'Krem Sayfa', texture: './assets/textures/paper_parchment.jpg', baseColor: '#F6EAD7', isTexture: true },
  { id: 'PAPER_OTTOMAN', label: 'Osmanlı Parşömen', texture: './assets/textures/paper_ottoman.jpg', baseColor: '#EBD9B7', isTexture: true },
  { id: 'PAPER_LINEN', label: 'Keten Kağıt', texture: './assets/textures/paper_linen.jpg', baseColor: '#F7F5F0', isTexture: true },
  { id: 'PAPER_NIGHT', label: 'Gece Dokusu', texture: './assets/textures/paper_night.jpg', baseColor: '#1D1B18', isTexture: true },
  { id: 'SOLID_CREAM', label: 'Düz Krem', texture: null, baseColor: '#F6EAD7', isTexture: false },
  { id: 'SOLID_WHITE', label: 'Saf Beyaz', texture: null, baseColor: '#FFFFFF', isTexture: false },
  { id: 'SOLID_SEPIA', label: 'Sepya', texture: null, baseColor: '#EFE2C8', isTexture: false },
  { id: 'SOLID_DARK', label: 'Gece Siyahı', texture: null, baseColor: '#161513', isTexture: false },
  { id: 'SOLID_PURE_BLACK', label: 'Tam Siyah', texture: null, baseColor: '#000000', isTexture: false },
  { id: 'SOLID_NAVY', label: 'Lacivert', texture: null, baseColor: '#0F172A', isTexture: false },
  { id: 'CUSTOM_COLOR', label: 'Özel Renk', texture: null, baseColor: '#F6EAD7', isTexture: false }
];

const COMPUTER_ARABIC_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const ARABIC_BASMALA = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ';
const TR_BASMALA = 'Bismillâhirrahmânirrahîm';

let cevsenCache = null;

async function loadCevsenDataset() {
  if (cevsenCache) return cevsenCache;
  const resp = await fetch('./assets/data/cevsen_babs.json');
  const data = await resp.json();
  const byNum = new Map();
  (data.babs || []).forEach((b, i) => {
    byNum.set(b.babNumber || i + 1, b);
  });
  cevsenCache = { byNum, closingDua: data.closingDua || null };
  return cevsenCache;
}

function toArabicIndic(num) {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

function hexLuminance(hex) {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function minimalDotHtml(color) {
  return `<span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:${color};vertical-align:middle;margin:0 8px;opacity:0.42;" aria-hidden="true"></span>`;
}

const ARABIC_HARAKAT_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_PREFIX_YA = ' يَا ';

function arabicBaseCharCount(text) {
  return String(text || '').replace(ARABIC_HARAKAT_RE, '').trim().length;
}

function splitArabicOpeningPrefix(phrases) {
  const cleaned = (phrases || []).map((p) => String(p || '').trim()).filter(Boolean);
  if (!cleaned.length) return { prefix: null, items: [] };
  const first = cleaned[0];
  const baseFirst = first.replace(ARABIC_HARAKAT_RE, '');
  if (cleaned.length >= 11 && !baseFirst.startsWith('يا')) {
    return { prefix: first, items: cleaned.slice(1) };
  }
  if (!baseFirst.startsWith('يا')) {
    const yaIdx = first.indexOf(ARABIC_PREFIX_YA);
    if (yaIdx > 4) {
      const prefix = first.slice(0, yaIdx).trim();
      const firstInv = first.slice(yaIdx + 1).trim();
      return { prefix, items: [firstInv, ...cleaned.slice(1)] };
    }
  }
  return { prefix: null, items: cleaned };
}

function splitLatinOpeningPrefix(phrases) {
  const cleaned = (phrases || []).map((p) => String(p || '').trim()).filter(Boolean);
  if (!cleaned.length) return { prefix: null, items: [] };
  const first = cleaned[0];
  if (cleaned.length >= 11) {
    return { prefix: first, items: cleaned.slice(1) };
  }
  for (const marker of [' yâ ', ' Yâ ', ' ya ', ' Ya ', ' Ey ']) {
    const idx = first.indexOf(marker);
    if (idx > 6 && !first.startsWith('Yâ') && !first.startsWith('Ey')) {
      return {
        prefix: first.slice(0, idx).trim(),
        items: [first.slice(idx + 1).trim(), ...cleaned.slice(1)]
      };
    }
  }
  return { prefix: null, items: cleaned };
}

let _measureCtx = null;

function measurePhraseWidthPx(text, fontSizePx, fontFamily) {
  try {
    if (!_measureCtx && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      _measureCtx = c.getContext('2d');
    }
    if (_measureCtx) {
      const fam = fontFamily || "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
      _measureCtx.font = `400 ${fontSizePx}px ${fam}`;
      return _measureCtx.measureText(String(text || '')).width;
    }
  } catch (_) {}
  return String(text || '').length * fontSizePx * 0.52;
}

function chunkList(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function renderStructuredPhrasesHtml({
  phrases,
  isRtl,
  fontSizePx,
  lineHeight,
  color,
  fontFamily,
  borderTop = 'none',
  extraClass = ''
}) {
  const { prefix, items } = isRtl
    ? splitArabicOpeningPrefix(phrases)
    : splitLatinOpeningPrefix(phrases);
  if (!prefix && !items.length) return '';

  const viewportW = (typeof window !== 'undefined' ? window.innerWidth : 390);
  const availableWidthPx = Math.max(240, Math.min(viewportW - 36, 624));
  const safetyScale = isRtl ? 1.08 : 1.04;
  const colGap3 = 10;
  const colGap2 = 12;
  const slot3 = (availableWidthPx - colGap3 * 2) / 3 - 6;
  const slot2 = (availableWidthPx - colGap2) / 2 - 6;

  const fitsSlot = (phrase, slotPx) =>
    measurePhraseWidthPx(phrase, fontSizePx, fontFamily) * safetyScale <= slotPx;

  const canUse3Cols = items.length >= 3 && chunkList(items, 3).every((row) => {
    if (row.length === 3) return row.every((p) => fitsSlot(p, slot3));
    if (row.length === 2) return row.every((p) => fitsSlot(p, slot2));
    return true;
  });

  const canUse2Cols = !canUse3Cols && items.length >= 2 && chunkList(items, 2).every((row) => {
    if (row.length === 2) return row.every((p) => fitsSlot(p, slot2));
    return true;
  });

  const columns = canUse3Cols ? 3 : (canUse2Cols ? 2 : 1);
  const rows = columns === 1 ? items.map((p) => [p]) : chunkList(items, columns);

  const dir = isRtl ? 'rtl' : 'ltr';
  const rowGap = isRtl ? '9px' : '8px';
  const colGap = columns === 3 ? `${colGap3}px` : `${colGap2}px`;
  const famStyle = fontFamily ? `font-family:${fontFamily};` : '';

  let inner = '';
  if (prefix) {
    inner += `<div style="text-align:center;font-size:${fontSizePx.toFixed(1)}px;line-height:${lineHeight};margin-bottom:8px;">${escapeHtml(prefix)}</div>`;
  }

  for (const row of rows) {
    const isMulti = row.length > 1;
    const colsStyle = isMulti
      ? `display:grid;grid-template-columns:repeat(${row.length}, minmax(0, 1fr));gap:${colGap};align-items:baseline;`
      : 'display:block;';
    const cells = row
      .map((p) => `<div style="text-align:center;min-width:0;">${escapeHtml(p)}</div>`)
      .join('');
    inner += `<div style="${colsStyle}font-size:${fontSizePx.toFixed(1)}px;line-height:${lineHeight};">${cells}</div>`;
  }

  return `<div class="${extraClass}" dir="${dir}" style="display:flex;flex-direction:column;gap:${rowGap};border-top:${borderTop};${famStyle}color:${color};">${inner}</div>`;
}

export class ReadingGuideController {
  constructor(readerRoot, sheetRoot, showToast) {
    this.readerRoot = readerRoot;
    this.sheetRoot = sheetRoot;
    this.showToast = showToast;
    this.guide = null;
    this.isCompleted = false;
    this.isDarkApp = false;
    this.onMarkCompleted = null;
    this.settings = loadCevsenSettings(false);
    this.dataset = null;
    this.currentPageIndex = 0;
    this._keyHandler = null;
  }

  async open({ guide, isCompleted, isDarkApp, onMarkCompleted }) {
    this.guide = guide;
    this.isCompleted = Boolean(isCompleted);
    this.isDarkApp = Boolean(isDarkApp);
    this.onMarkCompleted = onMarkCompleted;
    this.settings = loadCevsenSettings(this.isDarkApp);
    this.currentPageIndex = 0;

    this.readerRoot.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (guide.kind === 'CEVSEN' && !this.dataset) {
      this.readerRoot.innerHTML = `<div style="margin:auto;text-align:center;font-weight:700;">Cevşen yükleniyor...</div>`;
      try {
        this.dataset = await loadCevsenDataset();
      } catch (_) {
        this.showToast('Cevşen metni yüklenemedi.');
      }
    }
    this.render();
  }

  close() {
    if (this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    this.readerRoot.classList.add('hidden');
    this.readerRoot.innerHTML = '';
    document.body.style.overflow = '';
    this.guide = null;
  }

  updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    saveCevsenSettings(this.settings, this.isDarkApp);
    this.render();
  }

  _buildCevsenPages() {
    const babList = this.guide?.babNumbers || [];
    const pages = babList.map((babNum) => ({ type: 'bab', babNum }));
    if (this.guide?.includesClosingDua && this.dataset?.closingDua) {
      pages.push({ type: 'closing' });
    }
    return pages;
  }

  _subtitleForPage(pages, index) {
    if (!pages.length) return this.guide?.detailSubtitle || '';
    const safeIdx = Math.max(0, Math.min(index, pages.length - 1));
    const page = pages[safeIdx];
    const label = page.type === 'closing' ? 'Kapanış Duası' : `${page.babNum}. Bâb`;
    return `${label} · ${safeIdx + 1}/${pages.length}`;
  }

  render() {
    if (!this.guide) return;
    if (this._keyHandler) {
      window.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }

    const isCevsen = this.guide.kind === 'CEVSEN';
    const bgObj = CEVSEN_BACKGROUNDS.find((b) => b.id === this.settings.backgroundStyle) || CEVSEN_BACKGROUNDS[0];
    const effectiveBg = bgObj.id === 'CUSTOM_COLOR' ? this.settings.customBgColor : bgObj.baseColor;
    const isDarkPage = isCevsen
      ? hexLuminance(effectiveBg) < 0.42
      : document.body.classList.contains('theme-dark');

    const primaryInk = isDarkPage ? '#F3EEE6' : '#1A1714';
    const mutedInk = isDarkPage ? 'rgba(243,238,230,0.56)' : 'rgba(26,23,20,0.56)';
    const refrainColor = isDarkPage ? '#E88686' : '#A82C2C';
    const btnBg = isDarkPage ? 'rgba(243,238,230,0.11)' : 'rgba(26,23,20,0.065)';
    const borderCol = isDarkPage ? 'rgba(243,238,230,0.09)' : 'rgba(26,23,20,0.09)';

    this.readerRoot.style.backgroundColor = isCevsen ? effectiveBg : 'var(--canvas-bg)';
    this.readerRoot.style.backgroundImage = isCevsen && bgObj.texture ? `url('${bgObj.texture}')` : 'none';
    this.readerRoot.style.color = isCevsen ? primaryInk : 'var(--primary-text)';

    const scale = this.settings.fontScale || 1.20;
    const pages = isCevsen ? this._buildCevsenPages() : [];
    const safePageIndex = Math.max(0, Math.min(this.currentPageIndex, Math.max(0, pages.length - 1)));
    this.currentPageIndex = safePageIndex;

    const hasExtraModes = this.settings.showTranslit || this.settings.showMeaning;
    const subtitleText = isCevsen
      ? this._subtitleForPage(pages, safePageIndex)
      : this.guide.detailSubtitle;

    const monoBtnBg = isDarkPage ? '#FFFFFF' : '#15120F';
    const monoBtnInk = isDarkPage ? '#15120F' : '#FFFFFF';
    const bottomPad = this.isCompleted ? '42px' : '118px';

    let mainHtml = '';
    if (isCevsen) {
      const basmalaSize = (23 * scale).toFixed(1);
      const arabicSize = (22.5 * scale).toFixed(1);
      const refrainSize = (20 * scale).toFixed(1);
      const dot = minimalDotHtml(primaryInk);

      const cardsHtml = pages.map((page, idx) => {
        let cardInner = '';
        if (idx === 0) {
          cardInner += `<div class="basmala-block" style="padding:8px 0 14px;">`;
          if (this.settings.showArabic) {
            cardInner += `<div class="cevsen-arabic" style="font-family:${COMPUTER_ARABIC_FONT};font-size:${basmalaSize}px;line-height:1.85;color:${primaryInk};">${ARABIC_BASMALA}</div>`;
          }
          if (this.settings.showTranslit || !this.settings.showArabic) {
            cardInner += `<div style="margin-top:6px;font-weight:600;font-size:${(14.5 * scale).toFixed(1)}px;color:${this.settings.showArabic ? mutedInk : primaryInk};">${TR_BASMALA}</div>`;
          }
          cardInner += `</div>`;
        }

        if (page.type === 'bab') {
          const babNum = page.babNum;
          const bab = this.dataset?.byNum?.get(babNum);
          cardInner += `
            <div style="text-align:center;margin-bottom:14px;">
              <span style="display:inline-block;padding:5px 14px;border-radius:999px;background:${btnBg};font-size:12.5px;font-weight:700;color:${mutedInk};letter-spacing:0.04em;">${babNum}. Bâb</span>
            </div>
          `;
          if (bab) {
            if (this.settings.showArabic && bab.arabic?.length) {
              cardInner += renderStructuredPhrasesHtml({
                phrases: bab.arabic,
                isRtl: true,
                fontSizePx: 22.5 * scale,
                lineHeight: 1.82,
                color: primaryInk,
                fontFamily: COMPUTER_ARABIC_FONT,
                extraClass: 'cevsen-arabic'
              });
              if (bab.refrain?.arabic) {
                cardInner += `<div class="cevsen-refrain-arabic" style="font-family:${COMPUTER_ARABIC_FONT};font-size:${refrainSize}px;line-height:1.85;color:${refrainColor};">${escapeHtml(bab.refrain.arabic.trim())} ﴿${toArabicIndic(babNum)}﴾</div>`;
              }
            }
            if (this.settings.showTranslit && bab.transliteration?.length) {
              cardInner += renderStructuredPhrasesHtml({
                phrases: bab.transliteration,
                isRtl: false,
                fontSizePx: 15 * scale,
                lineHeight: 1.65,
                color: this.settings.showArabic ? mutedInk : primaryInk,
                borderTop: this.settings.showArabic ? `1px solid ${borderCol}` : 'none',
                extraClass: 'cevsen-translit'
              });
              if (bab.refrain?.transliteration) {
                cardInner += `<div class="cevsen-refrain-tr" style="color:${refrainColor};">${escapeHtml(bab.refrain.transliteration.trim())}</div>`;
              }
            }
            if (this.settings.showMeaning && bab.meaning?.length) {
              cardInner += renderStructuredPhrasesHtml({
                phrases: bab.meaning,
                isRtl: false,
                fontSizePx: 13.5 * scale,
                lineHeight: 1.6,
                color: mutedInk,
                borderTop: this.settings.showArabic || this.settings.showTranslit ? `1px solid ${borderCol}` : 'none',
                extraClass: 'cevsen-meaning'
              });
              if (bab.refrain?.meaning) {
                cardInner += `<div class="cevsen-refrain-tr" style="color:${refrainColor};opacity:0.84;">${escapeHtml(bab.refrain.meaning.trim())}</div>`;
              }
            }
          }
        } else {
          const dua = this.dataset?.closingDua;
          const duaSize = (21.5 * scale).toFixed(1);
          cardInner += `
            <div style="text-align:center;margin-bottom:14px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:${refrainColor};">100. BÂB SONU DUASI</div>
              <h3 style="margin:6px 0 0;font-size:19px;font-weight:700;">Cevşen Kapanış Duası</h3>
            </div>
          `;
          if (dua) {
            if (this.settings.showArabic && dua.arabic?.length) {
              cardInner += `<div class="cevsen-arabic" style="font-family:${COMPUTER_ARABIC_FONT};font-size:${duaSize}px;line-height:1.92;">${dua.arabic.map((s) => escapeHtml(s.trim())).join(dot)}</div>`;
            }
            if (this.settings.showTranslit && dua.transliteration?.length) {
              cardInner += `<div class="cevsen-translit" style="border-top:${this.settings.showArabic ? `1px solid ${borderCol}` : 'none'};font-size:${(14.5 * scale).toFixed(1)}px;color:${mutedInk};">${dua.transliteration.map((s) => escapeHtml(s.trim())).join(dot)}</div>`;
            }
            if (this.settings.showMeaning && dua.meaning?.length) {
              cardInner += `<div class="cevsen-meaning" style="border-top:${this.settings.showArabic || this.settings.showTranslit ? `1px solid ${borderCol}` : 'none'};font-size:${(13.5 * scale).toFixed(1)}px;">${dua.meaning.map((s) => escapeHtml(s.trim())).join(dot)}</div>`;
            }
          }
        }

        const swipeHint = pages.length > 1 && idx < pages.length - 1
          ? `<div style="margin-top:26px;text-align:center;font-size:11.5px;font-weight:600;color:${mutedInk};opacity:0.72;">Sonraki bâb için yukarı kaydır ↑</div>`
          : '';

        return `
          <article class="cevsen-card-slide" data-card-index="${idx}">
            <div class="cevsen-card-inner reader-scroll-feathered" style="padding-top:84px;padding-bottom:${bottomPad};border-color:${borderCol};">
              <div class="reader-column">${cardInner}${swipeHint}</div>
            </div>
          </article>
        `;
      }).join('');

      mainHtml = `<div class="cevsen-card-pager" id="cevsen-card-pager">${cardsHtml}</div>`;
    } else {
      let bodyHtml = `
        <div class="empty-state" style="margin:8px 0;padding:22px 20px;">
          <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;color:var(--muted-text);">${escapeHtml(this.guide.title)}</div>
          <h2 style="font-size:28px;">${escapeHtml(this.guide.assignmentHeadline)}</h2>
          <p>${escapeHtml(this.guide.detailSubtitle)}</p>
        </div>
      `;
      if (this.guide.mushafPageRange) {
        bodyHtml += `<div class="quran-row"><span style="color:var(--muted-text);">Mushaf Sayfaları</span><span>${escapeHtml(this.guide.mushafPageRange)}</span></div>`;
      }
      if (this.guide.surahSummary) {
        bodyHtml += `<div class="quran-row"><span style="color:var(--muted-text);">Sure Aralığı</span><span>${escapeHtml(this.guide.surahSummary)}</span></div>`;
      }
      if (this.guide.hizbBreakdown?.length) {
        bodyHtml += `<div class="section-kicker">HİZB DAĞILIMI (HER CÜZ 4 HİZB)</div>`;
        for (const line of this.guide.hizbBreakdown) {
          bodyHtml += `<div class="quran-row"><span>${escapeHtml(line)}</span></div>`;
        }
      }
      mainHtml = `
        <main class="reader-scroll reader-scroll-feathered" style="height:100%;padding-top:78px;padding-bottom:${bottomPad};">
          <div class="reader-column">${bodyHtml}</div>
        </main>
      `;
    }

    this.readerRoot.innerHTML = `
      <header class="reader-topbar" style="position:fixed;top:0;left:0;right:0;z-index:25;background:transparent;border:none;backdrop-filter:none;-webkit-backdrop-filter:none;">
        <button class="reader-circle-btn" id="reader-back-btn" style="background:${btnBg};color:${primaryInk};" aria-label="Geri">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="20" height="20"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
        </button>
        <div class="reader-title-wrap">
          <h2 class="reader-title" style="font-size:18px;">${escapeHtml(this.guide.assignmentHeadline)}</h2>
          <div class="reader-subtitle" id="reader-subtitle" style="color:${mutedInk};">${escapeHtml(subtitleText)}</div>
        </div>
        ${isCevsen ? `
          <button class="reader-circle-btn" id="reader-ba-btn" style="background:${btnBg};color:${primaryInk};" aria-label="Arapça, Okunuş ve Meal ayarları" title="Okuma İçeriği">
            <span class="ba-glyph" style="font-family:${COMPUTER_ARABIC_FONT};font-size:21px;">ب</span>
            ${hasExtraModes ? '<span class="ba-active-dot"></span>' : ''}
          </button>
          <button class="reader-circle-btn" id="reader-tune-btn" style="background:${btnBg};color:${primaryInk};" aria-label="Görünüm özelleştirme" title="Sayfa Özelleştir">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" width="19" height="19"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
          </button>
        ` : ''}
      </header>
      ${mainHtml}
      ${!this.isCompleted ? `
        <footer class="reader-bottom-bar">
          <button class="reader-done-btn" id="reader-mark-done-btn" style="background:${monoBtnBg};color:${monoBtnInk};">
            Okudum Olarak İşaretle
          </button>
        </footer>
      ` : ''}
    `;

    this.readerRoot.querySelector('#reader-back-btn')?.addEventListener('click', () => this.close());
    this.readerRoot.querySelector('#reader-ba-btn')?.addEventListener('click', () => this.openTextModesSheet());
    this.readerRoot.querySelector('#reader-tune-btn')?.addEventListener('click', () => this.openCustomizerSheet());
    this.readerRoot.querySelector('#reader-mark-done-btn')?.addEventListener('click', () => {
      if (this.onMarkCompleted) this.onMarkCompleted();
      this.close();
    });

    if (isCevsen) {
      const pager = this.readerRoot.querySelector('#cevsen-card-pager');
      const slides = Array.from(this.readerRoot.querySelectorAll('.cevsen-card-slide'));
      const subEl = this.readerRoot.querySelector('#reader-subtitle');

      const applyCardBlurTransitions = () => {
        if (!pager || !pager.clientHeight) return;
        const h = pager.clientHeight;
        const floatPage = pager.scrollTop / h;
        const nearest = Math.max(0, Math.min(pages.length - 1, Math.round(floatPage)));
        if (nearest !== this.currentPageIndex) {
          this.currentPageIndex = nearest;
          if (subEl) subEl.textContent = this._subtitleForPage(pages, nearest);
        }
        slides.forEach((slide, idx) => {
          const dist = Math.min(1, Math.abs(idx - floatPage));
          const inner = slide.querySelector('.cevsen-card-inner');
          if (!inner) return;
          const blurPx = (dist * 14).toFixed(2);
          const scaleVal = (1 - dist * 0.065).toFixed(4);
          const opacityVal = (1 - dist * 0.62).toFixed(3);
          const radiusPx = (dist * 28).toFixed(1);
          inner.style.filter = dist > 0.015 ? `blur(${blurPx}px)` : 'none';
          inner.style.transform = `scale(${scaleVal})`;
          inner.style.opacity = opacityVal;
          inner.style.borderRadius = `${radiusPx}px`;
          inner.style.borderWidth = dist > 0.03 ? '1px' : '0px';
        });
      };

      if (pager) {
        if (safePageIndex > 0) {
          pager.scrollTop = safePageIndex * pager.clientHeight;
        }
        applyCardBlurTransitions();
        let rafPending = false;
        pager.addEventListener('scroll', () => {
          if (rafPending) return;
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            applyCardBlurTransitions();
          });
        }, { passive: true });
      }

      this._keyHandler = (e) => {
        if (!pager || !this.sheetRoot.classList.contains('hidden')) return;
        if (e.key === 'ArrowDown' && this.currentPageIndex < pages.length - 1) {
          e.preventDefault();
          pager.scrollTo({ top: (this.currentPageIndex + 1) * pager.clientHeight, behavior: 'smooth' });
        } else if (e.key === 'ArrowUp' && this.currentPageIndex > 0) {
          e.preventDefault();
          pager.scrollTo({ top: (this.currentPageIndex - 1) * pager.clientHeight, behavior: 'smooth' });
        } else if (e.key === 'Escape') {
          this.close();
        }
      };
      window.addEventListener('keydown', this._keyHandler);
    }
  }

  openTextModesSheet() {
    const renderSheet = () => {
      const s = this.settings;
      this.sheetRoot.classList.remove('hidden');
      this.sheetRoot.innerHTML = `
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <div class="sheet-header">
            <h2>Okuma İçeriği</h2>
            <button class="icon-btn" id="sheet-close-btn" aria-label="Kapat">✕</button>
          </div>
          <p class="sheet-sub">Arapça metin, okunuş ve meal görünürlüğü</p>
          ${this.renderModeRow('showArabic', 'Arapça', 'Orijinal harekeli Arapça metin', s.showArabic)}
          ${this.renderModeRow('showTranslit', 'Okunuş', 'Türkçe harflerle okunuş (transkript)', s.showTranslit)}
          ${this.renderModeRow('showMeaning', 'Meal', 'Duaların Türkçe anlamı (meal)', s.showMeaning)}
        </div>
      `;
      this.sheetRoot.querySelector('#sheet-close-btn')?.addEventListener('click', () => this.closeSheet());
      this.sheetRoot.onclick = (e) => { if (e.target === this.sheetRoot) this.closeSheet(); };
      this.sheetRoot.querySelectorAll('[data-mode-key]').forEach((row) => {
        row.addEventListener('click', () => {
          const key = row.getAttribute('data-mode-key');
          const next = { ...this.settings, [key]: !this.settings[key] };
          if (!next.showArabic && !next.showTranslit && !next.showMeaning) {
            this.showToast('En az bir metin türü açık kalmalıdır.');
            return;
          }
          this.updateSettings(next);
          renderSheet();
        });
      });
    };
    renderSheet();
  }

  renderModeRow(key, title, desc, on) {
    return `
      <div class="toggle-row" data-mode-key="${key}" role="switch" aria-checked="${on}">
        <div>
          <div class="choice-title">${title}</div>
          <div class="choice-desc">${desc}</div>
        </div>
        <div class="switch-track ${on ? 'is-on' : ''}"><div class="switch-thumb"></div></div>
      </div>
    `;
  }

  openCustomizerSheet() {
    const renderSheet = () => {
      const s = this.settings;
      const textures = CEVSEN_BACKGROUNDS.filter((b) => b.isTexture);
      const solids = CEVSEN_BACKGROUNDS.filter((b) => !b.isTexture);

      this.sheetRoot.classList.remove('hidden');
      this.sheetRoot.innerHTML = `
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <div class="sheet-header">
            <h2>Okuma Özelleştirme</h2>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="pill-btn pill-btn-soft" id="cevsen-reset-btn" style="min-height:36px;padding:0 12px;font-size:12px;">Sıfırla</button>
              <button class="icon-btn" id="sheet-close-btn" aria-label="Kapat">✕</button>
            </div>
          </div>

          <div class="slider-row" style="background:var(--card-bg);padding:12px 14px;border-radius:20px;border:1px solid var(--border-subtle);">
            <div class="slider-head">
              <span>Yazı Boyutu</span>
              <span id="font-scale-pct">%${Math.round(s.fontScale * 100)}</span>
            </div>
            <input type="range" id="cevsen-font-slider" min="0.78" max="1.65" step="0.02" value="${s.fontScale}" />
          </div>

          <div class="field-label">Sayfa Dokuları</div>
          <div class="swatch-scroll">
            ${textures.map((t) => `
              <button class="texture-item ${s.backgroundStyle === t.id ? 'is-selected' : ''}" data-bg="${t.id}">
                <div class="texture-thumb" style="background-image:url('${t.texture}');background-color:${t.baseColor};">
                  ${s.backgroundStyle === t.id ? '<span style="width:24px;height:24px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;">✓</span>' : ''}
                </div>
                <span style="font-size:11px;font-weight:700;">${t.label}</span>
              </button>
            `).join('')}
          </div>

          <div class="field-label">Düz Arkaplanlar</div>
          <div class="swatch-scroll">
            ${solids.map((b) => {
              const col = b.id === 'CUSTOM_COLOR' ? s.customBgColor : b.baseColor;
              const dark = hexLuminance(col) < 0.44;
              return `
                <button class="color-swatch-item ${s.backgroundStyle === b.id ? 'is-selected' : ''}" data-bg="${b.id}">
                  <div class="color-swatch-circle" style="background:${col};color:${dark ? '#fff' : '#111'};">
                    ${s.backgroundStyle === b.id ? '✓' : (b.id === 'CUSTOM_COLOR' ? '🎨' : '')}
                  </div>
                  <span style="font-size:11px;font-weight:700;">${b.label}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${s.backgroundStyle === 'CUSTOM_COLOR' ? `
            <div class="toggle-row" style="cursor:default;">
              <span class="choice-title">Özel Sayfa Rengi</span>
              <input type="color" id="cevsen-custom-color" value="${s.customBgColor}" />
            </div>
          ` : ''}
        </div>
      `;

      this.sheetRoot.querySelector('#sheet-close-btn')?.addEventListener('click', () => this.closeSheet());
      this.sheetRoot.onclick = (e) => { if (e.target === this.sheetRoot) this.closeSheet(); };
      this.sheetRoot.querySelector('#cevsen-reset-btn')?.addEventListener('click', () => {
        const isDarkApp = document.body.classList.contains('theme-dark');
        this.isDarkApp = isDarkApp;
        this.updateSettings({
          backgroundStyle: isDarkApp ? 'SOLID_PURE_BLACK' : 'SOLID_WHITE',
          customBgColor: isDarkApp ? '#000000' : '#FFFFFF',
          fontScale: 1.20
        });
        renderSheet();
      });
      this.sheetRoot.querySelectorAll('[data-bg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.updateSettings({ backgroundStyle: btn.getAttribute('data-bg') });
          renderSheet();
        });
      });
      this.sheetRoot.querySelector('#cevsen-font-slider')?.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        const pctEl = this.sheetRoot.querySelector('#font-scale-pct');
        if (pctEl) pctEl.textContent = `%${Math.round(val * 100)}`;
        this.updateSettings({ fontScale: val });
      });
      this.sheetRoot.querySelector('#cevsen-custom-color')?.addEventListener('input', (e) => {
        this.updateSettings({ customBgColor: e.target.value, backgroundStyle: 'CUSTOM_COLOR' });
      });
    };
    renderSheet();
  }

  closeSheet() {
    this.sheetRoot.classList.add('hidden');
    this.sheetRoot.innerHTML = '';
  }
}
