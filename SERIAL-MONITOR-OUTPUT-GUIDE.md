# Serial Monitor Output Guide - ESP32 UAV Telemetry

## Overview
Panduan ini menjelaskan format output Serial Monitor yang dioptimalkan untuk ESP32 UAV telemetry system, termasuk data GPS built-in speed.

## Serial Monitor Configuration
- **Baud Rate**: 115200
- **Line Ending**: Newline (NL) atau Both NL & CR
- **Format**: Text output dengan separator untuk readability

## Output Format

### Normal Operation (GPS Fix Available)
```
==========================================
Tegangan : 17.25 V
Arus     : 2.45 A
Daya     : 42.26 W
>>> Relay MATI (Tegangan >= 17V)
GPS Lat  : -5.35845678°
GPS Lng  : 105.24567890°
Kecepatan: 45.32 km/h
GPS Fix  : Status 3
==========================================
```

### GPS Belum Fix
```
==========================================
Tegangan : 17.25 V
Arus     : 2.45 A
Daya     : 42.26 W
Status Relay Tetap: MATI
GPS      : Belum fix (status: 2), tidak publish ke MQTT
==========================================
```

### Emergency Mode Active
```
==========================================
Tegangan : 16.50 V
Arus     : 1.80 A
Daya     : 29.70 W
>>> Emergency CutOff AKTIF - Relay dipaksa MATI
GPS Lat  : -5.35845678°
GPS Lng  : 105.24567890°
Kecepatan: 0.00 km/h
GPS Fix  : Status 3
==========================================
```

## Data Fields Explanation

### Electrical Monitoring
| Field | Format | Unit | Range | Description |
|-------|--------|------|-------|-------------|
| Tegangan | XX.XX | V | 10-25V | Bus voltage dari INA219 sensor |
| Arus | XX.XX | A | 0-10A | Current dengan koreksi kalibrasi |
| Daya | XX.XX | W | 0-250W | Power = Tegangan × Arus |

### GPS Data (Only when GPS Fix Status ≥ 3)
| Field | Format | Unit | Range | Description |
|-------|--------|------|-------|-------------|
| GPS Lat | XX.XXXXXXXX | ° | -90 to 90 | Latitude (8 decimal precision) |
| GPS Lng | XX.XXXXXXXX | ° | -180 to 180 | Longitude (8 decimal precision) |
| Kecepatan | XX.XX | km/h | 0-200 | **GPS module built-in speed** dari `gps.state.speed_2d` |
| GPS Fix | Status X | - | 0-5 | GPS fix quality (3+ = valid) |

### Relay Status Messages
| Message | Condition | Action |
|---------|-----------|--------|
| `>>> Relay HIDUP (Tegangan <= 16.80V)` | Voltage drops to 16.8V | Relay activated (battery backup) |
| `>>> Relay MATI (Tegangan >= 17V)` | Voltage rises to 17V | Relay deactivated (main power OK) |
| `Status Relay Tetap: HIDUP` | Voltage in hysteresis zone (16.8-17V), relay was ON | No change |
| `Status Relay Tetap: MATI` | Voltage in hysteresis zone, relay was OFF | No change |
| `>>> Emergency CutOff AKTIF - Relay dipaksa MATI` | Emergency MQTT command received | Relay forced OFF |

## GPS Speed Data Source

### Built-in GPS Speed vs Calculated Speed

**✅ MENGGUNAKAN (Current Implementation)**:
```cpp
float speed_kmh = (gps.state.speed_2d * 0.0036); // GPS module built-in speed
```
- **Source**: GPS module `speed_2d` field (measured in mm/s)
- **Conversion**: mm/s × 0.0036 = km/h
- **Technology**: Doppler shift from multiple satellites + Kalman filtering
- **Accuracy**: High - works even at low speeds, independent of position update rate
- **Serial Output**: `Kecepatan: XX.XX km/h`

**❌ TIDAK MENGGUNAKAN (Deprecated Haversine)**:
```cpp
// Old method - unreliable at short intervals
speed = haversineDistance(oldPos, newPos) / deltaTime;
```
- **Problem**: GPS position accuracy ±5-10m, but UAV only moves ~13m/s @ 50km/h
- **Signal-to-Noise Ratio**: Very poor (1.4:1 at 50km/h, 0.5:1 at 20km/h)
- **Result**: Replaced with GPS module speed, Haversine only used as frontend fallback

## GPS Fix Status Levels

| Status | Meaning | Data Available | MQTT Publishing |
|--------|---------|----------------|-----------------|
| 0 | No GPS connection | ❌ | ❌ |
| 1 | GPS connected, no fix | ❌ | ❌ |
| 2 | GPS 2D fix (no altitude) | Partial | ❌ |
| 3 | GPS 3D fix | ✅ Lat/Lng/Speed | ✅ |
| 4 | GPS 3D fix + DGPS | ✅ High accuracy | ✅ |
| 5 | GPS RTK Fix | ✅ Very high accuracy | ✅ |

**Minimum requirement**: Status ≥ 3 untuk publish ke MQTT dan tampil di dashboard.

## Troubleshooting Serial Monitor Output

### Issue: "GPS belum fix" terus menerus
**Possible Causes**:
1. GPS module belum dapat signal satelit (posisi indoor/terhalang)
2. GPS antenna tidak terpasang dengan benar
3. Cold start GPS module (butuh 30-60 detik)
4. Koneksi Serial1 ke GPS tidak benar (RX=16, TX=17)

**Solutions**:
- Pindahkan ke outdoor area dengan view langit terbuka
- Tunggu 1-2 menit untuk GPS cold start acquisition
- Periksa koneksi wiring GPS module ke ESP32

### Issue: Kecepatan selalu 0.00 km/h padahal UAV bergerak
**Possible Causes**:
1. GPS module belum warm up (butuh beberapa reading untuk stabilisasi)
2. `gps.state.speed_2d` belum ter-update (GPS module issue)
3. Firmware GPS module outdated atau tidak support speed output

**Solutions**:
- Tunggu 5-10 detik setelah GPS fix untuk kecepatan stabil
- Update GPS module firmware via u-center (untuk u-blox modules)
- Verifikasi GPS library version: qqqlab_GPS_UBLOX terbaru

### Issue: Data Tegangan/Arus tidak muncul
**Possible Causes**:
1. INA219 sensor tidak terdeteksi di I2C bus
2. Koneksi I2C salah (SDA=21, SCL=22)
3. INA219 address conflict (default: 0x40)

**Solutions**:
- Jalankan I2C scanner untuk detect INA219 address
- Periksa koneksi SDA/SCL dan pull-up resistors
- Cek power supply ke INA219 (3.3V atau 5V)

## Update Interval

Semua data di Serial Monitor ter-update setiap **~1 second** sesuai dengan:
- INA219 sensor reading rate
- GPS update rate (configured: `gps.rate_ms = 100`, but Serial output throttled to 1Hz)
- MQTT publish interval

Separator line (`=====`) membantu membedakan setiap cycle update.

## Real-time Monitoring Tips

1. **Watch for GPS Fix**: Tunggu hingga `GPS Fix : Status 3` muncul sebelum flight
2. **Verify Speed Updates**: Saat UAV idle, speed harus ~0.00 km/h; saat bergerak harus berubah
3. **Monitor Relay Transitions**: Perhatikan hysteresis (16.8V → 17V) untuk validasi power management
4. **Check Emergency Response**: Saat emergency command, relay harus langsung MATI
5. **GPS Coordinate Precision**: 8 decimal places memberikan akurasi ~1mm (sufficient untuk UAV tracking)

## Integration with Dashboard

Setiap data yang muncul di Serial Monitor juga dipublish ke MQTT dan ditampilkan di dashboard:

| Serial Monitor Field | MQTT Topic | Dashboard Display |
|---------------------|------------|-------------------|
| Tegangan | `awikwoktegangan` | Voltage chart + Electrical Stats |
| Arus | `awikwokarus` | Current chart + Electrical Stats |
| Daya | `awikwokdaya` | Power chart + Electrical Stats |
| GPS Lat/Lng | `awikwokgps` | Map marker + Telemetry card |
| Kecepatan | `awikwokkecepatan` | Speed card + Flight statistics |
| Relay | `awikwokrelay` | Relay status indicator |

## Example Full Cycle Output

```
==========================================
Tegangan : 17.45 V
Arus     : 3.21 A
Daya     : 56.02 W
Status Relay Tetap: MATI
GPS Lat  : -5.35872341°
GPS Lng  : 105.24589123°
Kecepatan: 48.75 km/h
GPS Fix  : Status 3
==========================================
==========================================
Tegangan : 17.42 V
Arus     : 3.18 A
Daya     : 55.40 W
Status Relay Tetap: MATI
GPS Lat  : -5.35865987°
GPS Lng  : 105.24601456°
Kecepatan: 52.30 km/h
GPS Fix  : Status 3
==========================================
```

Dengan format ini, **data speed dari GPS built-in sudah tertampil optimal** di Serial Monitor dengan format yang konsisten dan mudah dibaca! 🚁✅
