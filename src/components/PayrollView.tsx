import React, { useMemo } from 'react';
import { EmployeeRecord, parseRupiah, formatRupiah } from '../types/employee';

interface PayrollViewProps {
  employees: EmployeeRecord[];
  onSelectEmployee: (emp: EmployeeRecord) => void;
}

export const PayrollView: React.FC<PayrollViewProps> = ({
  employees,
  onSelectEmployee,
}) => {
  const summary = useMemo(() => {
    let gajiDasar = 0;
    let tunjanganMakan = 0;
    let tpd = 0;
    let bbmAktif = 0;
    let bpjsTerdaftar = 0;
    const byDivisi: Record<string, { count: number; totalGaji: number }> = {};

    employees.forEach((e) => {
      const g = parseRupiah(e['GAJI DASAR']);
      const m = parseRupiah(e['TUNJANGAN MAKAN']);
      const t = parseRupiah(e['BESARAN TPD (TUNJANGAN PERJALANAN DINAS)']);
      gajiDasar += g;
      tunjanganMakan += m;
      tpd += t;

      if (String(e['STATUS TUNJANGAN BBM'] || '').toUpperCase() === 'AKTIF') {
        bbmAktif++;
      }
      if (String(e['NOMOR BPJS'] || '').trim() !== '') {
        bpjsTerdaftar++;
      }

      const div = String(e.DIVISI || 'LAINNYA').trim() || 'LAINNYA';
      if (!byDivisi[div]) {
        byDivisi[div] = { count: 0, totalGaji: 0 };
      }
      byDivisi[div].count += 1;
      byDivisi[div].totalGaji += g;
    });

    const divisions = Object.entries(byDivisi)
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.totalGaji - a.totalGaji);

    return {
      gajiDasar,
      tunjanganMakan,
      tpd,
      bbmAktif,
      bpjsTerdaftar,
      divisions,
    };
  }, [employees]);

  const maxDivGaji = summary.divisions[0]?.totalGaji || 1;

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Gaji Dasar / Bulan</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {formatRupiah(summary.gajiDasar)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Dari {employees.length} karyawan terdaftar
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Tunjangan Makan</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {formatRupiah(summary.tunjanganMakan)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Status BBM aktif: <span className="font-mono">{summary.bbmAktif}</span> orang
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Akumulasi TPD Dasar</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {formatRupiah(summary.tpd)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Tunjangan Perjalanan Dinas
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Kepesertaan BPJS TK</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {summary.bpjsTerdaftar} / {employees.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Nomor BPJS aktif tercatat
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          Distribusi Beban Gaji Dasar per Divisi
        </h3>
        <div className="space-y-3">
          {summary.divisions.map((div) => {
            const pct = Math.max(4, Math.round((div.totalGaji / maxDivGaji) * 100));
            return (
              <div key={div.name}>
                <div className="flex items-center justify-between gap-4 text-xs mb-1">
                  <span className="font-medium text-slate-800 truncate">
                    {div.name} ({div.count} orang)
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatRupiah(div.totalGaji)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-700 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Rincian Penggajian, Tunjangan &amp; BPJS Ketenagakerjaan
          </h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            UMR Kab. Malang: Rp 3.802.862
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Karyawan</th>
                <th className="py-3 px-4">Gol</th>
                <th className="py-3 px-4 text-right">Gaji Dasar</th>
                <th className="py-3 px-4 text-right">Harian</th>
                <th className="py-3 px-4 text-right">Tunj. Makan</th>
                <th className="py-3 px-4 text-right">TPD</th>
                <th className="py-3 px-4">BBM</th>
                <th className="py-3 px-4">CV &amp; No. BPJS TK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {employees.map((emp, idx) => {
                const bbmAktif =
                  String(emp['STATUS TUNJANGAN BBM'] || '').toUpperCase() === 'AKTIF';
                return (
                  <tr
                    key={`${emp.USER_ID_KARYAWAN || emp.NAMA}-${idx}`}
                    onClick={() => onSelectEmployee(emp)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{emp.NAMA}</div>
                      <div className="text-xs text-slate-500">
                        {emp.JABATAN || '-'} · {emp.DIVISI || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {emp.GOL || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {emp['GAJI DASAR'] || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {emp['BESAR GAJI HARIAN'] || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {emp['TUNJANGAN MAKAN'] || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {emp['BESARAN TPD (TUNJANGAN PERJALANAN DINAS)'] || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          bbmAktif ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {emp['STATUS TUNJANGAN BBM'] || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-800">
                        {emp['CV BPJS TK'] || '-'}
                      </div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums">
                        {emp['NOMOR BPJS'] || '-'}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
