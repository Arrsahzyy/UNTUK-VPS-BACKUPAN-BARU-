# Map Home Position Update - Koordinat Baru

## 📋 Perubahan yang Dilakukan

Posisi "Home" pada peta Real-Time Flight Path telah diubah dari lokasi **Lanud PM Bun Yamin** ke koordinat baru.

### Koordinat Lama (Lanud PM Bun Yamin)
- **Latitude**: -4.611611° (4°36'41.8"S)
- **Longitude**: 105.232861° (105°13'58.3"E)
- **Lokasi**: Lampung Selatan

### Koordinat Baru
- **Latitude**: -0.916186113900741° (0°54'58.3"S)
- **Longitude**: 100.45894086592043° (100°27'32.2"E)
- **Lokasi**: Sumatera Barat (Padang area)

---

## 🔧 File yang Dimodifikasi

### 1. `DASHBOARD/script.js` (Baris 47)
**Perubahan:**
```javascript
// SEBELUM:
DEFAULT_CENTER: [-4.611611, 105.232861], // Updated coordinates: 4°36'41.8"S 105°13'58.3"E

// SESUDAH:
DEFAULT_CENTER: [-0.916186113900741, 100.45894086592043], // Updated coordinates: 0°54'58.3"S 100°27'32.2"E
```

**Fungsi:** Menentukan posisi center peta dan marker "Home" saat dashboard pertama kali dibuka.

### 2. `script.js` (Root folder, Baris 47)
**Perubahan:**
```javascript
// SEBELUM:
DEFAULT_CENTER: [-5.358400, 105.311700], // ITERA Lampung

// SESUDAH:
DEFAULT_CENTER: [-0.916186113900741, 100.45894086592043], // Updated coordinates: 0°54'58.3"S 100°27'32.2"E
```

**Fungsi:** Backup konfigurasi untuk konsistensi.

### 3. `DASHBOARD/server_fixed.js` (Baris 62-63)
**Perubahan:**
```javascript
// SEBELUM:
GPS_BASE: {
    latitude: parseFloat(process.env.GPS_BASE_LAT) || -4.628431,
    longitude: parseFloat(process.env.GPS_BASE_LNG) || 105.2190444
}

// SESUDAH:
GPS_BASE: {
    latitude: parseFloat(process.env.GPS_BASE_LAT) || -0.916186113900741,
    longitude: parseFloat(process.env.GPS_BASE_LNG) || 100.45894086592043
}
```

**Fungsi:** Koordinat dasar untuk dummy data generator (testing purpose, saat MQTT belum terhubung).

---

## 🎯 Dampak Perubahan

### ✅ Yang Berubah:
1. **Home Marker** pada peta sekarang menunjuk ke koordinat baru
2. **Center Map** saat pertama kali dibuka akan berada di posisi baru
3. **Dummy Data GPS** (jika diaktifkan) akan generate koordinat sekitar posisi baru

### ❌ Yang TIDAK Berubah:
1. ✅ Sistem tracking GPS real-time tetap berfungsi normal
2. ✅ Auto-follow UAV tetap aktif
3. ✅ Flight path recording tetap berjalan
4. ✅ Geofencing system tidak terpengaruh
5. ✅ Speed calculation dan telemetry display tetap normal
6. ✅ MQTT connection dan ESP32 integration tetap stabil
7. ✅ Chart, electrical monitoring, dan semua fungsi lain tidak berubah

---

## 🧪 Testing

### Langkah Testing:
1. **Start Server**
   ```powershell
   cd "E:\PROJECT\UAV DASHBOARD LAST\DASHBOARD"
   node server_fixed.js
   ```

2. **Buka Dashboard**
   - URL: http://localhost:3003
   - Tunggu loading screen selesai

3. **Verifikasi Peta**
   - ✅ Peta harus terpusat di koordinat baru (-0.916°S, 100.459°E)
   - ✅ Home marker (ikon rumah) harus berada di koordinat baru
   - ✅ Zoom level tetap 15 (tidak berubah)

4. **Test GPS Tracking**
   - Hubungkan ESP32 dengan MQTT
   - Verifikasi GPS data masuk
   - ✅ Marker UAV harus muncul di posisi GPS real-time
   - ✅ Auto-follow tetap berfungsi (peta follow UAV)
   - ✅ Flight path tetap terekam

5. **Test Dummy Data (Opsional)**
   - Edit `server_fixed.js`: Set `DUMMY_DATA.ENABLED = true`
   - Restart server
   - ✅ Dummy GPS harus generate koordinat sekitar posisi baru

---

## 🗺️ Informasi Geografis

### Koordinat Baru Detail:
```
Decimal Degrees: -0.916186113900741, 100.45894086592043
DMS (Degrees Minutes Seconds): 0°54'58.3"S 100°27'32.2"E
UTM Zone: 47N
```

### Area Coverage:
- **Region**: Sumatera Barat
- **Kota Terdekat**: Padang
- **Zona Waktu**: WIB (UTC+7)

---

## 📝 Catatan Penting

1. **Koordinat Presisi Tinggi**: Koordinat baru memiliki presisi 15 digit desimal (akurasi ~1mm), sangat cocok untuk tracking UAV presisi tinggi.

2. **Environment Variable**: Jika menggunakan file `.env`, tambahkan:
   ```env
   GPS_BASE_LAT=-0.916186113900741
   GPS_BASE_LNG=100.45894086592043
   ```

3. **Geofencing**: Jika ada geofence yang sudah dibuat sebelumnya untuk area Lampung, perlu di-reset dan dibuat ulang untuk area Padang.

4. **Tile Loading**: Posisi baru berada di area berbeda, tiles peta akan di-download ulang saat pertama kali akses (normal behavior).

5. **Data Historis**: Flight path yang sudah terekam sebelumnya (jika ada) tetap tersimpan dengan koordinat lama.

---

## ✅ Checklist Verifikasi

Setelah perubahan, pastikan:

- [x] ✅ File `script.js` berhasil diubah (DEFAULT_CENTER)
- [x] ✅ File `DASHBOARD/script.js` berhasil diubah (DEFAULT_CENTER)
- [x] ✅ File `server_fixed.js` berhasil diubah (GPS_BASE)
- [x] ✅ Tidak ada syntax error di semua file
- [x] ✅ Koordinat baru valid (latitude -90 to 90, longitude -180 to 180)
- [ ] 🧪 Peta terbuka di posisi baru (perlu testing manual)
- [ ] 🧪 Home marker tampil di koordinat baru (perlu testing manual)
- [ ] 🧪 GPS tracking ESP32 masih berfungsi (perlu testing dengan hardware)

---

## 🔄 Rollback (Jika Diperlukan)

Jika ingin kembali ke koordinat Lanud PM Bun Yamin:

```javascript
// Ubah kembali di script.js dan DASHBOARD/script.js:
DEFAULT_CENTER: [-4.611611, 105.232861], // Lanud PM Bun Yamin

// Ubah kembali di server_fixed.js:
GPS_BASE: {
    latitude: -4.628431,
    longitude: 105.2190444
}
```

---

**Tanggal Update**: 7 Oktober 2025  
**Versi**: 1.0.0  
**Status**: ✅ Selesai - Siap Testing
