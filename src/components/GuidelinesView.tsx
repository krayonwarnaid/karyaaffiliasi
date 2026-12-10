import React from 'react';
import { BANNED_AI_CLICHES } from '../utils/textAudit';

export function GuidelinesView() {
  const rules = [
    {
      title: '01. Bahasa Percakapan Lokal & Kata Ganti Tepat',
      detail:
        'Sesuaikan sapaan dengan target audiens: pakai "gue/lo" untuk Gen Z atau anak kos urban agar akrab, dan "aku/kamu" atau sapaan "bunda/mom" untuk segmen rumah tangga atau profesional.',
    },
    {
      title: '02. Bebas Terjemahan Kaku & Klise AI',
      detail:
        'Algoritma dan penonton langsung men-skip video yang terdengar seperti iklan kaku atau narasi robot. Hindari frasa klise agar retensi 3 detik pertama tetap tinggi.',
    },
    {
      title: '03. Variasi Anti-Shadowban Lintas Persona',
      detail:
        'Saat mengunggah beberapa video untuk satu keranjang kuning, jangan hanya mengganti gambar B-roll. Ubah pola kalimat pembuka (hook), sudut pandang emosi, dan kata kunci pembuka di tiap video.',
    },
    {
      title: '04. Fokus Pain Point & Manfaat Nyata',
      detail:
        'Penonton membeli solusi dari masalah mereka (misal: baju cepat kusut saat buru-buru ke kantor), bukan angka spesifikasi (misal: daya 800 watt) tanpa konteks.',
    },
    {
      title: '05. Pacing 15–25 Detik (45–65 Kata)',
      detail:
        'Bagi skrip secara ketat: Hook (0–3 detik) untuk menghentikan scroll, Body (3–18 detik) untuk demonstrasi manfaat, dan CTA (18–25 detik) yang mengarahkan ke keranjang kuning atau etalase.',
    },
  ];

  return (
    <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-6 sm:p-8 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
      <h2 className="text-xl font-bold text-slate-900 tracking-tight">
        Standar Copywriting &amp; Anti-Shadowban Afiliasi Indonesia
      </h2>
      <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
        Aturan strategis yang diterapkan otomatis oleh mesin pembuat konten untuk menjaga
        konversi dan keamanan akun di TikTok Shop, Shopee Video, IG Reels, dan YT Shorts.
      </p>

      <div className="grid grid-cols-1 gap-3 mt-6">
        {rules.map((rule) => (
          <div
            key={rule.title}
            className="p-4 rounded-2xl bg-white/60 border border-white/80"
          >
            <h3 className="text-sm font-bold text-slate-900">{rule.title}</h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{rule.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 rounded-2xl bg-amber-50/75 border border-amber-200/70">
        <h3 className="text-xs font-semibold text-amber-900 mb-1.5">
          Daftar Frasa Klise yang Diblokir &amp; Diaudit Otomatis
        </h3>
        <p className="text-xs text-amber-900/80 leading-relaxed">
          {BANNED_AI_CLICHES.join(' · ')}
        </p>
      </div>
    </div>
  );
}
