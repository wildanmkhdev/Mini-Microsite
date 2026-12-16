import React from 'react';
import { ArrowUpRight, Zap } from 'lucide-react';
import './WhatsAppAdmin.css';

/* ==========================================================================
   WhatsApp Link Rotator — logika rotasi admin + tombol CTA dalam satu berkas
   Mendistribusikan chat pelanggan ke beberapa nomor admin (Tim 1 - Tim 6)
   Berurutan dari Tim 2, Tim 3, Tim 4, Tim 5, dan Tim 6 (round-robin).
   Tim 1 dinonaktifkan.
   ========================================================================== */

// Helper normalisasi nomor telepon ke format internasional 62...
export function normalizePhoneNumber(phone) {
  if (!phone) return '';
  // Hapus karakter selain angka
  let cleaned = phone.toString().replace(/\D/g, '');

  // Jika diawali 08..., ganti 0 dengan 62
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

// Daftar nomor WhatsApp Admin yang disediakan.
// `active: false` menonaktifkan nomor dari rotasi tanpa menghapus datanya.
export const WA_ADMIN_POOL = [
  {
    id: 1,
    team: 'Tim 1',
    label: 'Admin Tim 1',
    displayNumber: '0838-6107-0987',
    rawNumber: '838-6107-0987',
    cleanNumber: normalizePhoneNumber('838-6107-0987'),
    status: 'online',
    active: false
  },
  {
    id: 2,
    team: 'Tim 2',
    label: 'Admin Tim 2',
    displayNumber: '0878-3272-4588',
    rawNumber: '087832724588',
    cleanNumber: normalizePhoneNumber('087832724588'),
    status: 'online',
    active: true
  },
  {
    id: 3,
    team: 'Tim 3',
    label: 'Admin Tim 3',
    displayNumber: '0857-8466-1543',
    rawNumber: '857-8466-1543',
    cleanNumber: normalizePhoneNumber('857-8466-1543'),
    status: 'online',
    active: true
  },
  {
    id: 4,
    team: 'Tim 4',
    label: 'Admin Tim 4',
    displayNumber: '0878-5393-1763',
    rawNumber: '878-5393-1763',
    cleanNumber: normalizePhoneNumber('878-5393-1763'),
    status: 'online',
    active: true
  },
  {
    id: 5,
    team: 'Tim 5',
    label: 'Admin Tim 5',
    displayNumber: '0831-7632-6063',
    rawNumber: '831-7632-6063',
    cleanNumber: normalizePhoneNumber('831-7632-6063'),
    status: 'online',
    active: true
  },
  {
    id: 6,
    team: 'Tim 6',
    label: 'Admin Tim 6',
    displayNumber: '0851-5816-0683',
    rawNumber: '851-5816-0683',
    cleanNumber: normalizePhoneNumber('851-5816-0683'),
    status: 'online',
    active: true
  }
];

const STORAGE_LAST_ADMIN_KEY = 'jokitugas_last_wa_admin_id';
const STORAGE_ROTATION_INDEX_KEY = 'jokitugas_wa_rotation_index';

/**
 * Mendapatkan admin berikutnya dengan algoritma Rotator:
 * - 'round-robin': Bergantian secara merata 1 -> 2 -> 3 -> 4 -> 5 -> 1... (Default)
 * - 'random-no-repeat': Acak tetapi tidak akan memilih nomor yang sama dua kali berturut-turut.
 *
 * @param {'round-robin' | 'random-no-repeat'} strategy
 * @returns {object} Objek data admin terpilih
 */
export function getRotatedAdmin(strategy = 'round-robin') {
  // Hanya admin yang aktif yang ikut rotasi.
  const pool = WA_ADMIN_POOL.filter((admin) => admin.active !== false);
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];

  if (strategy === 'round-robin') {
    let lastIndex = -1;
    try {
      const stored = localStorage.getItem(STORAGE_ROTATION_INDEX_KEY);
      if (stored !== null) lastIndex = parseInt(stored, 10);
    } catch {
      // localStorage mungkin dinonaktifkan
    }

    const nextIndex = (isNaN(lastIndex) || lastIndex >= pool.length - 1) ? 0 : lastIndex + 1;
    try {
      localStorage.setItem(STORAGE_ROTATION_INDEX_KEY, nextIndex.toString());
      localStorage.setItem(STORAGE_LAST_ADMIN_KEY, pool[nextIndex].id.toString());
    } catch {
      // ignore
    }
    return pool[nextIndex];
  }

  // Fallback: 'random-no-repeat'
  let lastId = null;
  try {
    const storedId = localStorage.getItem(STORAGE_LAST_ADMIN_KEY);
    if (storedId) lastId = parseInt(storedId, 10);
  } catch {
    // ignore
  }

  // Saring admin agar tidak sama dengan admin yang baru saja dihubungi
  const availablePool = pool.filter((admin) => admin.id !== lastId);
  const candidatePool = availablePool.length > 0 ? availablePool : pool;

  // Pilih secara acak dari calon admin
  const randomIndex = Math.floor(Math.random() * candidatePool.length);
  const selectedAdmin = candidatePool[randomIndex];

  // Simpan ID yang baru dipilih ke localStorage
  try {
    localStorage.setItem(STORAGE_LAST_ADMIN_KEY, selectedAdmin.id.toString());
  } catch {
    // ignore
  }

  return selectedAdmin;
}

/**
 * Membuat link WhatsApp dengan nomor hasil rotasi dan pesan otomatis
 *
 * @param {string} customMessage
 * @param {'round-robin' | 'random-no-repeat'} strategy
 * @returns {{ url: string, admin: object }}
 */
export function generateRotatedWaUrl(customMessage, strategy = 'round-robin') {
  const admin = getRotatedAdmin(strategy);
  const defaultMsg = 'Halo Admin @jokitugasaja_id, saya ingin order / tanya info joki tugas. Mohon infonya ya!';
  const message = customMessage || defaultMsg;
  const url = `https://wa.me/${admin.cleanNumber}?text=${encodeURIComponent(message)}`;

  return { url, admin };
}

/**
 * Membuka WhatsApp langsung dengan rotator
 *
 * @param {string} message
 * @param {'round-robin' | 'random-no-repeat'} strategy
 * @returns {object} Admin yang terpilih
 */
export function openRotatedWhatsApp(message, strategy = 'round-robin') {
  const { url, admin } = generateRotatedWaUrl(message, strategy);
  window.open(url, '_blank', 'noopener,noreferrer');
  return admin;
}

/* ==========================================================================
   Komponen tombol CTA WhatsApp
   ========================================================================== */

export default function WhatsAppAdmin() {
  const handleClickWA = () => {
    const defaultMsg = 'Halo Admin @jokitugasaja_id, saya ingin order joki tugas. Mohon dibantu estimasi harga dan waktu pengerjaan ya kak!';
    // Round-robin ke Tim 2, Tim 3, Tim 4, Tim 5, dan Tim 6 (Tim 1 nonaktif)
    openRotatedWhatsApp(defaultMsg, 'round-robin');
  };

  return (
    <section className="linktree-block">
      <div className="wa-rotator-container">
        {/* Tombol Tunggal WhatsApp dengan Border Beam Berputar & Floating Bounce */}
        <div className="wa-beam-outer-wrapper wa-bounce-target">
          <div className="wa-ambient-glow" aria-hidden="true" />
          <div className="wa-beam-runner">
            <div className="wa-spinning-beam" aria-hidden="true" />
            <button
              type="button"
              className="wa-rotator-btn glass-panel"
              onClick={handleClickWA}
              aria-label="Hubungi Admin WhatsApp"
            >
              <div className="wa-icon-wrapper">
                <svg className="wa-svg-icon" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span className="wa-radar-dot"></span>
              </div>

              <div className="wa-btn-content">
                <span className="wa-btn-main-title">Chat WhatsApp Admin</span>
                <p className="wa-btn-subtitle">
                  <Zap size={11} className="zap-icon" /> Fast Response • Terhubung Otomatis ke Tim Siap
                </p>
              </div>

              <div className="wa-action-icon">
                <ArrowUpRight size={20} />
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
