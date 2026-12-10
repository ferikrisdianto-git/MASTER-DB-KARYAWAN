import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';

type BundleFileKey = 'Code.gs' | 'index.html' | 'manifest.json' | 'sw.js';

const BUNDLE_FILES: Array<{
  key: BundleFileKey;
  title: string;
  target: string;
  desc: string;
}> = [
  {
    key: 'Code.gs',
    title: 'Code.gs',
    target: 'Google Apps Script',
    desc: 'Backend Web App (doPost text/plain, LockService, fungsi setup() 1x jalan, baca header dinamis & jaga formula manual).',
  },
  {
    key: 'index.html',
    title: 'index.html',
    target: 'GitHub Pages',
    desc: 'Frontend PWA JavaScript murni tanpa framework/library eksternal, lengkap dengan konstanta API /exec, filter, CRUD, dan cache luring.',
  },
  {
    key: 'manifest.json',
    title: 'manifest.json',
    target: 'GitHub Pages',
    desc: 'Konfigurasi PWA standalone (start_url & scope relatif "./") agar siap dipasang ke layar utama HP Android dan iOS.',
  },
  {
    key: 'sw.js',
    title: 'sw.js',
    target: 'GitHub Pages',
    desc: 'Service Worker murni untuk menyimpan cache antarmuka PWA dan meneruskan permintaan POST Apps Script dengan aman.',
  },
];

export const DeployBundleView: React.FC = () => {
  const [activeFile, setActiveFile] = useState<BundleFileKey>('Code.gs');
  const [contents, setContents] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all(
      BUNDLE_FILES.map(async (f) => {
        const res = await fetch(`/deploy-bundle/${f.key}`);
        const text = await res.text();
        return [f.key, text] as const;
      })
    )
      .then((entries) => {
        if (!mounted) return;
        const map: Record<string, string> = {};
        entries.forEach(([k, v]) => {
          map[k] = v;
        });
        setContents(map);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const currentCode = contents[activeFile] || '';
  const currentMeta = BUNDLE_FILES.find((f) => f.key === activeFile)!;

  const handleCopy = async () => {
    if (!currentCode) return;
    await navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (filename: string, text?: string) => {
    const body = text ?? contents[filename] ?? '';
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Paket Siap Deploy: GitHub Pages + Google Apps Script
        </h2>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Seluruh berkas di bawah ini ditulis menggunakan JavaScript murni tanpa framework maupun
          library eksternal, dengan antarmuka berbahasa Indonesia dan siap diunggah ke GitHub
          Pages serta Google Apps Script.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-slate-200 pt-5">
          <div>
            <div className="text-xs font-semibold text-teal-800">01. Pasang Backend</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Buka Google Sheets Induk &rarr; Ekstensi &rarr; Apps Script. Tempel isi{' '}
              <span className="font-mono">Code.gs</span> lalu jalankan fungsi{' '}
              <span className="font-mono">setup()</span> satu kali.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold text-teal-800">02. Deploy Web App</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Pilih Terapkan &rarr; Deployment Baru &rarr; Web app. Atur{' '}
              <strong>Execute as: Me</strong> dan <strong>Access: Anyone</strong>, lalu salin URL{' '}
              <span className="font-mono">/exec</span>.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold text-teal-800">03. Isi Konstanta API</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Tempel URL <span className="font-mono">/exec</span> pada konstanta{' '}
              <span className="font-mono">const API = '...'</span> di dalam{' '}
              <span className="font-mono">index.html</span>.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold text-teal-800">04. Unggah ke GitHub Pages</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Unggah <span className="font-mono">index.html</span>,{' '}
              <span className="font-mono">manifest.json</span>,{' '}
              <span className="font-mono">sw.js</span>, dan ikon PNG ke repositori GitHub lalu
              aktifkan GitHub Pages.
            </p>
          </div>
        </div>
      </div>

      {/* Ikon PWA siap unduh */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/deploy-bundle/icon-192.png"
            alt="Ikon PWA Database Karyawan"
            className="w-11 h-11 rounded-xl border border-slate-200"
          />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Aset Ikon PWA (192px, 512px, Maskable &amp; Apple Touch)
            </div>
            <div className="text-xs text-slate-500">
              Simpan di folder yang sama dengan index.html di GitHub Pages Anda.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'].map(
            (iconName) => (
              <a
                key={iconName}
                href={`/deploy-bundle/${iconName}`}
                download={iconName}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{iconName}</span>
              </a>
            )
          )}
        </div>
      </div>

      {/* Viewer Kode Lengkap */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            {BUNDLE_FILES.map((f) => {
              const active = activeFile === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setActiveFile(f.key)}
                  className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.title}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload(activeFile)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh {activeFile}</span>
            </button>
          </div>
        </div>

        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{currentMeta.desc}</span>
          </div>
          <span className="font-mono text-slate-500 shrink-0">{currentMeta.target}</span>
        </div>

        <pre className="p-4 max-h-[520px] overflow-auto bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed">
          <code>{loading ? 'Memuat berkas...' : currentCode}</code>
        </pre>
      </div>
    </div>
  );
};
