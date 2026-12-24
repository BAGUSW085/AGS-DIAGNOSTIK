// Contoh masukan latihan, terpisah dari riwayat yang dijadikan pembanding.
const AGOS_LATIHAN = {
      'GV01': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2008, engine: 'J20A', km: 98000,
        complaint: 'Mesin pincang getar kasar saat idle dan akselerasi, check engine berkedip',
        symptom: 'Silinder #2 misfire, tenaga turun saat digas',
        dtc: 'P0302', stft: 8, ltft: 5, rpm: 710, o2: 0.45, map: 42, maf: 2.9, ect: 90,
        system_filter: 'Pengapian'
      },
      'GV02': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2009, engine: 'J20A', km: 118000,
        complaint: 'Mesin bisa distarter tapi susah hidup atau mendadak mati saat panas',
        symptom: 'Cranking kuat, RPM di scanner 0 rpm, api koil hilang',
        dtc: 'P0335', stft: '', ltft: '', rpm: 0, o2: '', map: '', maf: '', ect: 92,
        system_filter: 'Pengapian'
      },
      'GV07': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2010, engine: 'J20A', km: 125000,
        complaint: 'Mesin brebet ringan, knalpot bau bensin dan lampu check engine menyala',
        symptom: 'Tegangan A/F sensor depan tidak responsif di live data',
        dtc: 'P0131', stft: 14, ltft: 9, rpm: 780, o2: 0.18, map: 38, maf: 3.1, ect: 90,
        system_filter: 'Emisi'
      },
      'GV09': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2009, engine: 'J20A', km: 115000,
        complaint: 'Idle kasar bergetar, tarikan loyo di tanjakan, lampu check engine menyala',
        symptom: 'Campuran bahan bakar terlalu kurus (STFT/LTFT tinggi), suara desis vakum',
        dtc: 'P0171', stft: 18, ltft: 21, rpm: 740, o2: 0.25, map: 44, maf: 2.4, ect: 89,
        system_filter: 'Bahan Bakar'
      },
      'GV12': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2008, engine: 'J20A', km: 128000,
        complaint: 'Suhu mesin naik hampir overheat saat macet dan AC tidak dingin saat berhenti',
        symptom: 'Kipas radiator utama tidak berputar saat suhu panas atau AC ON',
        dtc: 'P0480', stft: '', ltft: '', rpm: 800, o2: '', map: '', maf: '', ect: 105,
        system_filter: 'Pendingin'
      },
      'GV14': {
        brand: 'Suzuki', model: 'Grand Vitara JB420', year: 2011, engine: 'J20A', km: 88000,
        complaint: 'Lampu indikator ABS menyala terus di speedometer saat berjalan',
        symptom: 'Sensor kecepatan roda depan kanan terbaca 0 km/jam',
        dtc: 'C1021', stft: '', ltft: '', rpm: 760, o2: '', map: '', maf: '', ect: 88,
        system_filter: 'Kelistrikan'
      },
      'K001': {
        brand: 'Toyota', model: 'Avanza', year: 2015, engine: '1.3 K3-VE', km: 85400, complaint: 'Mesin brebet saat idle',
        symptom: 'Idle tidak stabil, RPM naik turun, tenaga sedikit berkurang',
        dtc: 'P0171', stft: 18, ltft: 12, rpm: 750, o2: 0.50, map: 38, maf: 2.8, ect: 88,
        system_filter: 'Udara'
      },
      'K002': {
        brand: 'Honda', model: 'Brio', year: 2017, engine: '1.2 L12B', km: 62300, complaint: 'Mesin pincang saat idle',
        symptom: 'RPM rendah, mesin bergetar, normal saat rpm dinaikkan',
        dtc: 'P0171', stft: 16, ltft: 10, rpm: 720, o2: 0.45, map: 40, maf: 2.6, ect: 90,
        system_filter: 'Udara'
      },
      'K003': {
        brand: 'Mitsubishi', model: 'Xpander', year: 2019, engine: '1.5 4A91', km: 94200, complaint: 'Check engine menyala',
        symptom: 'Konsumsi BBM meningkat, respons mesin kurang baik',
        dtc: 'P0131', stft: 14, ltft: 8, rpm: 800, o2: 0.22, map: 39, maf: 3.0, ect: 91,
        system_filter: 'Bahan Bakar'
      },
      'K005': {
        brand: 'Suzuki', model: 'Ertiga', year: 2017, engine: '1.4 K14B', km: 71500, complaint: 'Mesin susah hidup pagi hari',
        symptom: 'Starter lama, setelah hidup mesin normal',
        dtc: '', stft: 5, ltft: 3, rpm: 850, o2: 0.45, map: 36, maf: '', ect: 48,
        system_filter: 'Pendingin'
      },
      'K006': {
        brand: 'Toyota', model: 'Yaris', year: 2016, engine: '1.5 2NR-FE', km: 108600, complaint: 'Mesin kehilangan tenaga',
        symptom: 'Akselerasi lambat, RPM sulit naik, check engine menyala',
        dtc: 'P0101', stft: 4, ltft: 6, rpm: 780, o2: 0.50, map: 45, maf: 1.8, ect: 90,
        system_filter: 'Udara'
      },
      'K007': {
        brand: 'Honda', model: 'Mobilio', year: 2016, engine: '1.5 L15Z1', km: 78900, complaint: 'RPM idle terlalu tinggi',
        symptom: 'RPM bertahan sekitar 1.500 rpm, turun sedikit setelah mesin panas',
        dtc: 'P0507', stft: 8, ltft: 6, rpm: 1500, o2: 0.50, map: 55, maf: 5.5, ect: 87,
        system_filter: 'Udara'
      },
      'K008': {
        brand: 'Mitsubishi', model: 'Xpander', year: 2020, engine: '1.5 4A91', km: 112400, complaint: 'Check engine dan mesin tidak stabil',
        symptom: 'Idle bergetar, akselerasi tersendat',
        dtc: 'P0172', stft: -15, ltft: -10, rpm: 760, o2: 0.78, map: 35, maf: 4.5, ect: 92,
        system_filter: 'Bahan Bakar'
      },
      'K012': {
        brand: 'Honda', model: 'Crv', year: 2015, engine: '2.0 R20A', km: 96800, complaint: 'Mesin pincang',
        symptom: 'Mesin agak pincang atau bergetar saat rpm rendah',
        dtc: 'P0171', stft: 10, ltft: 10, rpm: '', o2: '', map: '', maf: '', ect: '',
        system_filter: 'Udara'
      }
    };
if (typeof module !== "undefined" && module.exports) module.exports = AGOS_LATIHAN;
