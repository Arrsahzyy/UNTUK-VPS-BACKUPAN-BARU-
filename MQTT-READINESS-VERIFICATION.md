# MQTT Readiness Verification

This checklist membantu memastikan dashboard `swarnakasaiteratd.tech` siap menerima telemetri dari ESP32 melalui broker HiveMQ.

## 1. Konfigurasi Frontend
- Dashboard memuat library `mqtt.min.js`, kemudian menginisialisasi `FrontendMQTTClient` dan `Tracking` module segera setelah halaman utama selesai dirender. Keduanya memakai koneksi WebSocket TLS ke `wss://broker.hivemq.com:8884/mqtt`. Pastikan halaman termuat tanpa error JavaScript.
- `FrontendMQTTClient` otomatis mensubscribe tujuh topik telemetri (`awikwokgps`, `awikwokkecepatan`, `awikwoktegangan`, `awikwokarus`, `awikwokdaya`, `awikwokrelay`, `awikwokemergency`) dan menyalakan indikator status (konektivitas, relay, log aktivitas) begitu tersambung.
- Payload masing-masing topik diproses dan langsung memicu pembaruan UI, statistik, serta event custom agar komponen lain (chart dan peta tracking) ikut sinkron.

## 2. Pengujian via VPS
1. Masuk ke VPS: `ssh <user>@swarnakasaiteratd.tech` lalu `cd` ke direktori proyek dashboard.
2. Pastikan kode terbaru sudah diterapkan dan dependensi produksi terinstal: `git pull`, `npm ci --omit=dev`, dan restart proses (contoh `pm2 restart uav-dashboard`).
3. Instal klien MQTT bila belum ada: `sudo apt-get update && sudo apt-get install -y mosquitto-clients`.
4. Kirim payload uji ke tiap topik untuk melihat pembaruan realtime di browser (bisa gunakan tab Activity Log):
   - GPS: `mosquitto_pub -h broker.hivemq.com -p 1883 -t awikwokgps -m '{"lat":-5.359,"lng":105.315}'`
   - Kecepatan: `mosquitto_pub -h broker.hivemq.com -p 1883 -t awikwokkecepatan -m '27.5'`
   - Tegangan: `mosquitto_pub ... -t awikwoktegangan -m '15.2'`
   - Arus: `mosquitto_pub ... -t awikwokarus -m '1.8'`
   - Daya: `mosquitto_pub ... -t awikwokdaya -m '27.4'`
   - Relay: `mosquitto_pub ... -t awikwokrelay -m '1'`
   - Emergency: `mosquitto_pub ... -t awikwokemergency -m 'off'`
5. Buka `https://swarnakasaiteratd.tech`, login, lalu amati:
   - Status MQTT berubah ke Connected dan log menerima pesan.
   - Peta mengikuti koordinat uji.
   - Panel listrik, statistik, dan status relay berubah sesuai payload.

## 3. Checklist Produksi
- Domain menggunakan HTTPS sehingga websocket TLS ke HiveMQ tidak diblok oleh browser.
- Firewall VPS mengizinkan koneksi keluar ke `broker.hivemq.com` pada port 8884 (HTTPS) dan 1883 (opsional untuk CLI pengujian tanpa TLS).
- Gunakan `pm2 logs --lines 100 uav-dashboard` setelah pengujian untuk memastikan tidak ada error runtime.

Jika semua langkah di atas berhasil, dashboard siap menerima telemetri langsung dari ESP32 melalui MQTT HiveMQ dan menampilkannya secara realtime.
