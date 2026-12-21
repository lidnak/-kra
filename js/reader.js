/**
 * Okudum Web — Full-screen Cevşen-ül Kebir Reader (100 Bâbs + Closing Dua, 6 Arabic Calligraphy
 * Scripts, 4 Paper Textures, Solid & Custom Colors, and Arabic "ب" Text-Modes Sheet) + Kur'an Guide.
 */
import { loadCevsenSettings, saveCevsenSettings } from './storage.js';

export const CEVSEN_SCRIPTS = [
  { id: 'HUSREV', name: 'Hüsrev Hattı', subtitle: 'Osmanlı Mushaf', family: "'Amiri Quran', serif", sizeMul: 1.0, lineMul: 2.08 },
  { id: 'AMIRI', name: 'Klasik Nesih', subtitle: 'Bulaq Hattı', family: "'Amiri', serif", sizeMul: 1.04, lineMul: 1.90 },
  { id: 'MEDINE', name: 'Medine Hattı', subtitle: 'Mushaf Nesih', family: "'Scheherazade New', serif", sizeMul: 1.06, lineMul: 1.94 },
  { id: 'RIKA', name: "Rik'a Hattı", subtitle: 'Osmanlı El Yazması', family: "'Aref Ruqaa', serif", sizeMul: 1.0, lineMul: 1.98 },
  { id: 'ZARIF', name: 'Zarif Hat', subtitle: 'İnce Nesih', family: "'Lateef', serif", sizeMul: 1.16, lineMul: 1.84 },
  { id: 'MODERN', name: 'Modern Nesih', subtitle: 'Dengeli Hat', family: "'Noto Naskh Arabic', serif", sizeMul: 0.96, lineMul: 1.84 }
];

export const CEVSEN_BACKGROUNDS = [
  { id: 'PAPER_PARCHMENT', label: 'Krem Sayfa', texture: './assets/textures/paper_parchment.jpg', baseColor: '#F6EAD7', isTexture: true },
  { id: 'PAPER_OTTOMAN', label: 'Osmanlı Parşömen', texture: './assets/textures/paper_ottoman.jpg', baseColor: '#EBD9B7', isTexture: true },
  { id: 'PAPER_LINEN', label: 'Keten Kağıt', texture: './assets/textures/paper_linen.jpg', baseColor: '#F7F5F0', isTexture: true },
  { id: 'PAPER_NIGHT', label: 'Gece Dokusu', texture: './assets/textures/paper_night.jpg', baseColor: '#1D1B18', isTexture: true },
  { id: 'SOLID_CREAM', label: 'Düz Krem', texture: null, baseColor: '#F6EAD7', isTexture: false },
  { id: 'SOLID_WHITE', label: 'Saf Beyaz', texture: null, baseColor: '#FFFFFF', isTexture: false },
  { id: 'SOLID_SEPIA', label: 'Sepya', texture: null, baseColor: '#EFE2C8', isTexture: false },
  { id: 'SOLID_DARK', label: 'Gece Siyahı', texture: null, baseColor: '#161513', isTexture: false },
  { id: 'SOLID_NAVY', label: 'Lacivert', texture: null, baseColor: '#0F172A', isTexture: false },
  { id: 'CUSTOM_COLOR', label: 'Özel Renk', texture: null, baseColor: '#F6EAD7', isTexture: false }
];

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

function rosetteSvg(outer, inner, center) {
  const petals = [];
  for (let i = 0; i < 8; i++) {
    const rad = (i * Math.PI * 2) / 8 - Math.PI / 2;
    const px = 12 + Math.cos(rad) * 5.6;
    const py = 12 + Math.sin(rad) * 5.6;
    petals.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.4" fill="${outer}"/>`);
    petals.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.1" fill="${inner}"/>`);
  }
  return `<span class="inline-rosette" aria-hidden="true"><svg viewBox="0 0 24 24">${petals.join('')}<circle cx="12" cy="12" r="3.6" fill="${outer}"/><circle cx="12" cy="12" r="2.1" fill="${center}"/><circle cx="12" cy="12" r="1.0" fill="${outer}"/></svg></span>`;
}

function medallionHtml(babNumber, accent, centerBg, family) {
  return `<span class="inline-medallion" aria-hidden="true"><svg viewBox="0 0 42 26" fill="none"><path d="M11 3.5C3.2 8 3.2 18 11 22.5" stroke="${accent}" stroke-width="1.9" stroke-linecap="round"/><path d="M31 3.5C38.8 8 38.8 18 31 22.5" stroke="${accent}" stroke-width="1.9" stroke-linecap="round"/><circle cx="4.8" cy="13" r="2.3" fill="${accent}"/><circle cx="4.8" cy="13" r="0.95" fill="${centerBg}"/><circle cx="37.2" cy="13" r="2.3" fill="${accent}"/><circle cx="37.2" cy="13" r="0.95" fill="${centerBg}"/></svg><span style="color:${accent};font-family:${family};">${toArabicIndic(babNumber)}</span></span>`;
}

function tripleFlowerHtml(color) {
  const star = `<svg width="11" height="11" viewBox="0 0 12 12"><g stroke="${color}" stroke-width="1.3" stroke-linecap="round"><line x1="6" y1="1.2" x2="6" y2="10.8"/><line x1="1.8" y1="3.6" x2="10.2" y2="8.4"/><line x1="1.8" y1="8.4" x2="10.2" y2="3.6"/></g><circle cx="6" cy="6" r="1.4" fill="${color}"/></svg>`;
  return `<div class="triple-flower" aria-hidden="true">${star}${star}${star}</div>`;
}

export class ReadingGuideController {
  constructor(readerRoot, sheetRoot, showToast) {
    this.readerRoot = readerRoot;
    this.sheetRoot = sheetRoot;
    this.showToast = showToast;
    this.guide = null;
    this.isCompleted = false;
    this.onMarkCompleted = null;
    this.checkedBabs = new Set();
    this.settings = loadCevsenSettings(false);
    this.dataset = null;
  }

  async open({ guide, isCompleted, isDarkApp, onMarkCompleted }) {
    this.guide = guide;
    this.isCompleted = Boolean(isCompleted);
    this.onMarkCompleted = onMarkCompleted;
    this.settings = loadCevsenSettings(isDarkApp);
    this.checkedBabs = new Set(isCompleted ? (guide.babNumbers || []) : []);

    this.readerRoot.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (guide.kind === 'CEVSEN' && !this.dataset) {
      this.readerRoot.innerHTML = `<div style="margin:auto;text-align:center;font-weight:700;">Cevşen yükleniyor...</div>`;
      try {
        this.dataset = await loadCevsenDataset();
      } catch (err) {
        this.showToast('Cevşen metni yüklenemedi.');
      }
    }
    this.render();
  }

  close() {
    this.readerRoot.classList.add('hidden');
    this.readerRoot.innerHTML = '';
    document.body.style.overflow = '';
    this.guide = null;
  }

  updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    saveCevsenSettings(this.settings);
    this.render();
  }

  render() {
    if (!this.guide) return;
    const isCevsen = this.guide.kind === 'CEVSEN';
    const bgObj = CEVSEN_BACKGROUNDS.find((b) => b.id === this.settings.backgroundStyle) || CEVSEN_BACKGROUNDS[0];
    const effectiveBg = bgObj.id === 'CUSTOM_COLOR' ? this.settings.customBgColor : bgObj.baseColor;
    const isDarkPage = isCevsen
      ? hexLuminance(effectiveBg) < 0.42
      : document.body.classList.contains('theme-dark');

    const primaryInk = isDarkPage ? '#F5EFE6' : '#15120F';
    const mutedInk = isDarkPage ? 'rgba(245,239,230,0.72)' : 'rgba(21,18,15,0.72)';
    const refrainColor = isDarkPage ? '#FF7A7A' : '#C81E1E';
    const rosetteOuter = isDarkPage ? '#7EB4F8' : '#2A5796';
    const rosetteInner = isDarkPage ? '#2E5485' : '#7CA4D6';
    const btnBg = isDarkPage ? 'rgba(245,239,230,0.12)' : 'rgba(21,18,15,0.08)';
    const borderCol = isDarkPage ? 'rgba(245,239,230,0.14)' : 'rgba(21,18,15,0.12)';
    const topScrim = isCevsen
      ? `${effectiveBg}${bgObj.texture ? 'BF' : 'F0'}`
      : 'var(--sheet-bg)';

    this.readerRoot.style.backgroundColor = isCevsen ? effectiveBg : 'var(--canvas-bg)';
    this.readerRoot.style.backgroundImage = isCevsen && bgObj.texture ? `url('${bgObj.texture}')` : 'none';
    this.readerRoot.style.color = isCevsen ? primaryInk : 'var(--primary-text)';

    const scriptObj = CEVSEN_SCRIPTS.find((s) => s.id === this.settings.script) || CEVSEN_SCRIPTS[0];
    const scale = this.settings.fontScale || 1.0;
    const babList = this.guide.babNumbers || [];
    const hasExtraModes = this.settings.showTranslit || this.settings.showMeaning;

    const subtitleText = isCevsen
      ? `${this.guide.title} · ${this.checkedBabs.size}/${babList.length}`
      : this.guide.detailSubtitle;

    let bodyHtml = '';
    if (isCevsen) {
      const basmalaSize = (26 * scriptObj.sizeMul * scale).toFixed(1);
      bodyHtml += `<div class="basmala-block">`;
      if (this.settings.showArabic) {
        bodyHtml += `<div class="cevsen-arabic" style="font-family:${scriptObj.family};font-size:${basmalaSize}px;line-height:${scriptObj.lineMul};">${ARABIC_BASMALA}</div>`;
      }
      if (this.settings.showTranslit || !this.settings.showArabic) {
        bodyHtml += `<div style="margin-top:6px;font-weight:700;font-size:${(15.5 * scale).toFixed(1)}px;color:${this.settings.showArabic ? mutedInk : primaryInk};">${TR_BASMALA}</div>`;
      }
      bodyHtml += `</div>`;

      const arabicSize = (24 * scriptObj.sizeMul * scale).toFixed(1);
      const refrainSize = (21.5 * scriptObj.sizeMul * scale).toFixed(1);
      const checkedInk = isDarkPage ? '#A7F3C2' : '#0E4F29';

      for (const babNum of babList) {
        const checked = this.checkedBabs.has(babNum);
        const bab = this.dataset?.byNum?.get(babNum);
        const ink = checked ? checkedInk : primaryInk;
        const refCol = checked ? checkedInk : refrainColor;
        const rOut = checked ? checkedInk : rosetteOuter;
        const rIn = checked ? (isDarkPage ? 'rgba(46,173,102,0.35)' : 'rgba(54,184,108,0.28)') : rosetteInner;
        const rosette = rosetteSvg(rOut, rIn, effectiveBg);

        let innerHtml = '';
        if (bab) {
          if (this.settings.showArabic && bab.arabic?.length) {
            const parts = bab.arabic.map((p) => p.trim()).filter(Boolean);
            const allShort = parts.length >= 6 && parts.every((p) => p.length <= 22);
            if (allShort) {
              innerHtml += `
                <div class="cevsen-arabic-grid" style="font-family:${scriptObj.family};font-size:${arabicSize}px;color:${ink};">
                  ${parts.map((p) => `<span class="cevsen-grid-item">${escapeHtml(p)}</span>`).join('')}
                </div>
              `;
            } else {
              const joined = parts.map((p) => escapeHtml(p)).join(` <span style="opacity:0.35;margin:0 4px;">•</span> `);
              innerHtml += `<div class="cevsen-arabic" style="font-family:${scriptObj.family};font-size:${arabicSize}px;line-height:${scriptObj.lineMul};color:${ink};">${joined}</div>`;
            }
            if (bab.refrain?.arabic) {
              innerHtml += `<div class="cevsen-arabic-refrain" style="font-family:${scriptObj.family};font-size:${refrainSize}px;color:${refCol};">${escapeHtml(bab.refrain.arabic.trim())} <span style="font-size:0.88em;">﴿${toArabicIndic(babNum)}﴾</span></div>`;
            }
          }
          if (this.settings.showTranslit && bab.transliteration?.length) {
            const trJoined = bab.transliteration.map((p) => escapeHtml(p.trim())).filter(Boolean).join(` ${rosette} `);
            innerHtml += `<div class="cevsen-translit" style="border-top:${this.settings.showArabic ? `1px solid ${borderCol}` : 'none'};font-size:${(15 * scale).toFixed(1)}px;color:${this.settings.showArabic ? mutedInk : ink};">${trJoined}</div>`;
            if (bab.refrain?.transliteration) {
              innerHtml += `<div class="cevsen-refrain-tr" style="color:${refCol};">${escapeHtml(bab.refrain.transliteration.trim())}</div>`;
            }
          }
          if (this.settings.showMeaning && bab.meaning?.length) {
            const mJoined = bab.meaning.map((p) => escapeHtml(p.trim())).filter(Boolean).join(' · ');
            innerHtml += `<div class="cevsen-meaning" style="border-top:${this.settings.showArabic || this.settings.showTranslit ? `1px solid ${borderCol}` : 'none'};font-size:${(13.5 * scale).toFixed(1)}px;color:${ink};">${mJoined}</div>`;
            if (bab.refrain?.meaning) {
              innerHtml += `<div class="cevsen-refrain-tr" style="color:${refCol};opacity:0.88;">${escapeHtml(bab.refrain.meaning.trim())}</div>`;
            }
          }
        }

        bodyHtml += `
          <section class="cevsen-bab-section" data-bab="${babNum}">
            <div class="cevsen-bab-title-clean">${babNum}. Bâb</div>
            ${innerHtml}
          </section>
        `;
      }

      // Closing Dua when Bâb 100 is included
      if (this.guide.includesClosingDua && this.dataset?.closingDua) {
        const dua = this.dataset.closingDua;
        const rosette = rosetteSvg(rosetteOuter, rosetteInner, effectiveBg);
        const duaSize = (22.5 * scriptObj.sizeMul * scale).toFixed(1);
        let duaInner = '';
        if (this.settings.showArabic && dua.arabic?.length) {
          duaInner += `<div class="cevsen-arabic" style="font-family:${scriptObj.family};font-size:${duaSize}px;line-height:${scriptObj.lineMul};">${dua.arabic.map((s) => escapeHtml(s.trim())).join(` ${rosette} `)}</div>`;
        }
        if (this.settings.showTranslit && dua.transliteration?.length) {
          duaInner += `<div class="cevsen-translit" style="border-top:${this.settings.showArabic ? `1px solid ${borderCol}` : 'none'};font-size:${(14.5 * scale).toFixed(1)}px;color:${mutedInk};">${dua.transliteration.map((s) => escapeHtml(s.trim())).join(` ${rosette} `)}</div>`;
        }
        if (this.settings.showMeaning && dua.meaning?.length) {
          duaInner += `<div class="cevsen-meaning" style="border-top:${this.settings.showArabic || this.settings.showTranslit ? `1px solid ${borderCol}` : 'none'};font-size:${(13.5 * scale).toFixed(1)}px;">${dua.meaning.map((s) => escapeHtml(s.trim())).join(' · ')}</div>`;
        }
        bodyHtml += `
          <section class="cevsen-bab-section">
            <div style="text-align:center;margin-bottom:14px;">
              <span class="bab-pill" style="background:${btnBg};color:${refrainColor};font-size:11px;letter-spacing:0.06em;">100. BÂB SONU DUASI</span>
              <h3 style="margin:8px 0 0;font-size:20px;font-weight:800;">Cevşen Kapanış Duası</h3>
            </div>
            ${duaInner}
            ${tripleFlowerHtml(primaryInk)}
          </section>
        `;
      }
    } else {
      // Kur'an Mushaf Guide
      bodyHtml += `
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
    }

    const monoBtnBg = isDarkPage ? '#FFFFFF' : '#15120F';
    const monoBtnInk = isDarkPage ? '#15120F' : '#FFFFFF';

    this.readerRoot.innerHTML = `
      <header class="reader-topbar" style="background:${topScrim};border-color:${borderCol};">
        <button class="reader-circle-btn" id="reader-back-btn" style="background:${btnBg};color:${primaryInk};" aria-label="Geri">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="21" height="21"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
        </button>
        <div class="reader-title-wrap">
          <h2 class="reader-title">${escapeHtml(this.guide.assignmentHeadline)}</h2>
          <div class="reader-subtitle">${escapeHtml(subtitleText)}</div>
        </div>
        ${isCevsen ? `
          <button class="reader-circle-btn" id="reader-ba-btn" style="background:${btnBg};color:${primaryInk};border:1px solid ${borderCol};" aria-label="Arapça, Okunuş ve Meal ayarları" title="Okuma İçeriği">
            <span class="ba-glyph">ب</span>
            ${hasExtraModes ? '<span class="ba-active-dot"></span>' : ''}
          </button>
          <button class="reader-circle-btn" id="reader-tune-btn" style="background:${btnBg};color:${primaryInk};border:1px solid ${borderCol};" aria-label="Hat ve arkaplan özelleştirme" title="Hat & Sayfa Özelleştir">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" width="20" height="20"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
          </button>
        ` : ''}
      </header>
      <main class="reader-scroll">
        <div class="reader-column">${bodyHtml}</div>
      </main>
      ${!this.isCompleted ? `
        <footer class="reader-bottom-bar" style="background:${topScrim};border-color:${borderCol};">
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
    this.readerRoot.querySelectorAll('[data-toggle-bab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = Number(btn.getAttribute('data-toggle-bab'));
        if (this.checkedBabs.has(num)) this.checkedBabs.delete(num);
        else this.checkedBabs.add(num);
        const scrollTop = this.readerRoot.querySelector('.reader-scroll')?.scrollTop || 0;
        this.render();
        const sc = this.readerRoot.querySelector('.reader-scroll');
        if (sc) sc.scrollTop = scrollTop;
      });
    });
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

          <div class="field-label">Hat Seçimi</div>
          <div class="script-grid">
            ${CEVSEN_SCRIPTS.map((sc) => `
              <button class="script-card ${s.script === sc.id ? 'is-selected' : ''}" data-script="${sc.id}">
                <span class="script-preview" style="font-family:${sc.family};">بِسْمِ اللّٰهِ</span>
                <span class="script-name">${sc.name}</span>
                <span class="script-sub">${sc.subtitle}</span>
              </button>
            `).join('')}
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
        this.updateSettings({
          script: 'HUSREV',
          backgroundStyle: isDarkApp ? 'PAPER_NIGHT' : 'PAPER_PARCHMENT',
          customBgColor: '#F6EAD7',
          fontScale: 1.0
        });
        renderSheet();
      });
      this.sheetRoot.querySelectorAll('[data-script]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.updateSettings({ script: btn.getAttribute('data-script') });
          renderSheet();
        });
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
