import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from './formatDate';

/**
 * Ringkas data sensor agar laporan PDF tidak penuh duplikat per 3 detik:
 * Ambil 1 sampel per 1 menit + semua momen saat status hujan/cahaya berubah.
 */
function summarizeSensorRows(rows = [], intervalMs = 60000) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const result = [];
  let lastKept = null;
  let lastTime = null;

  for (const row of rows) {
    const t = new Date(row.recorded_at || row.timestamp || 0).getTime();
    const stateChanged =
      !lastKept ||
      Boolean(row.rain_detected) !== Boolean(lastKept.rain_detected) ||
      (row.light_status || '') !== (lastKept.light_status || '');
    const intervalElapsed = lastTime === null || Number.isNaN(t) || Math.abs(lastTime - t) >= intervalMs;

    if (stateChanged || intervalElapsed) {
      result.push(row);
      lastKept = row;
      lastTime = Number.isNaN(t) ? lastTime : t;
    }
  }
  return result;
}

/**
 * Ekspor data riwayat sensor atau aktivitas atap ke berkas PDF
 */
export function exportToPdf(rows = [], dataType = 'activities') {
  const isSensors = dataType === 'sensors';
  const finalRows = isSensors ? summarizeSensorRows(rows, 60000) : rows;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const title = isSensors
    ? 'SkyShelter V2.0 — Laporan Rekaman Sensor IoT'
    : 'SkyShelter V2.0 — Laporan Log Aktivitas Atap';
  const today = new Date().toISOString().slice(0, 10);
  const printedAt = formatDateTime(new Date().toISOString());

  // Header
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 16);

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  const summaryNote = isSensors ? '  •  Interval 1 Menit & Perubahan Status' : '';
  doc.text(`Dicetak pada: ${printedAt} WIB  •  Total Data: ${finalRows.length} baris${summaryNote}`, 14, 22);

  if (isSensors) {
    const head = [['Waktu (WIB)', 'ID Perangkat', 'Status Hujan', 'Analog', 'Cahaya (lux)', 'Suhu (°C)', 'Kelembapan (%)']];
    const body = finalRows.map((r) => [
      formatDateTime(r.recorded_at || r.timestamp),
      r.device_id || 'roof-001',
      r.rain_detected ? 'Hujan Terdeteksi' : 'Kering',
      r.rain_analog_value != null ? String(r.rain_analog_value) : '-',
      r.light_lux != null ? `${Math.round(r.light_lux)} lx` : '-',
      r.temperature != null ? `${Number(r.temperature).toFixed(1)} °C` : '-',
      r.humidity != null ? `${Math.round(r.humidity)}%` : '-',
    ]);

    autoTable(doc, {
      startY: 28,
      head,
      body: body.length > 0 ? body : [['Tidak ada data sensor', '-', '-', '-', '-', '-', '-']],
      styles: { fontSize: 8.5, cellPadding: 3 },
      headStyles: { fillColor: [2, 132, 199], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  } else {
    const head = [['Waktu (WIB)', 'ID Perangkat', 'Aktivitas', 'Sumber', 'Keterangan / Penyebab', 'Hasil']];
    const body = finalRows.map((a) => [
      formatDateTime(a.created_at || a.timestamp),
      a.device_id || 'roof-001',
      a.event_type || '-',
      a.source || '-',
      a.cause || '-',
      a.result || '-',
    ]);

    autoTable(doc, {
      startY: 28,
      head,
      body: body.length > 0 ? body : [['Tidak ada data aktivitas', '-', '-', '-', '-', '-']],
      styles: { fontSize: 8.5, cellPadding: 3 },
      headStyles: { fillColor: [2, 132, 199], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 4: { cellWidth: 95 } },
    });
  }

  doc.save(`skyshelter_${dataType}_${today}.pdf`);
}
