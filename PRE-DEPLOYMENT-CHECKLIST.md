# 🔍 UAV Dashboard - Pre-Deployment Checklist

> **Gunakan checklist ini sebelum demo KRTI 2025**

---

## 📅 1 Minggu Sebelum Kompetisi

### Digital Ocean VPS
- [ ] Droplet sudah dibuat (2GB RAM, Singapore region)
- [ ] IP Address sudah dicatat: `___________________`
- [ ] SSH access working: `ssh deploy@IP_ADDRESS`
- [ ] Firewall configured (UFW): ports 22, 80, 443 open
- [ ] System updated: `sudo apt update && sudo apt upgrade -y`

### Domain & DNS
- [ ] Domain `swarnakasaiteratd.tech` sudah registered
- [ ] DNS A record pointing ke IP droplet
- [ ] DNS propagation complete (test: `nslookup swarnakasaiteratd.tech`)
- [ ] Domain accessible dari 3+ networks berbeda

### SSL Certificate
- [ ] Let's Encrypt SSL installed: `sudo certbot certificates`
- [ ] Certificate valid until: `___________________` (min. 30 hari)
- [ ] Auto-renewal cron job configured
- [ ] HTTPS accessible: `https://swarnakasaiteratd.tech`
- [ ] No certificate warnings di browser

### Application Deployment
- [ ] Code uploaded ke VPS (via git clone atau SCP)
- [ ] Dependencies installed: `npm install --production`
- [ ] `.env` file created dengan production values
- [ ] JWT_SECRET & SESSION_SECRET generated (random 32+ chars)
- [ ] ALLOWED_ORIGINS includes domain production
- [ ] DUMMY_DATA_ENABLED=false di `.env`

### PM2 Process Manager
- [ ] PM2 installed: `pm2 --version`
- [ ] App started dengan PM2: `pm2 start ecosystem.config.js --env production`
- [ ] PM2 status shows "online": `pm2 status`
- [ ] PM2 startup script enabled: `pm2 startup` executed
- [ ] PM2 process list saved: `pm2 save`
- [ ] Logs accessible: `pm2 logs uav-dashboard`

### Nginx Reverse Proxy
- [ ] Nginx installed: `nginx -v`
- [ ] Site config created: `/etc/nginx/sites-available/uav-dashboard`
- [ ] Symlink created: `/etc/nginx/sites-enabled/uav-dashboard`
- [ ] Nginx config test passed: `sudo nginx -t`
- [ ] Nginx reloaded: `sudo systemctl reload nginx`
- [ ] Nginx status: `sudo systemctl status nginx` (active/running)

### MQTT Integration
- [ ] HiveMQ broker accessible dari VPS: `ping broker.hivemq.com`
- [ ] Server logs show "Connected to MQTT Broker"
- [ ] ESP32 topics subscribed: awikwokgps, awikwoktegangan, awikwokarus, etc.
- [ ] Test publish dari ESP32 → dashboard receives data

### ESP32 Firmware
- [ ] WiFi credentials updated untuk venue WiFi (jika sudah tahu)
- [ ] MQTT topics unchanged (awikwok*)
- [ ] Serial Monitor @ 115200 baud shows "Terhubung!" message
- [ ] Sensors connected: INA219 (I2C), GPS (Serial1), Relay (GPIO)
- [ ] Firmware uploaded to ESP32 successfully

---

## 🧪 Testing (1 Minggu Sebelum)

### Basic Accessibility
- [ ] Dashboard accessible via `https://swarnakasaiteratd.tech` (HTTPS)
- [ ] No SSL certificate errors
- [ ] Page loads in <3 seconds
- [ ] Login page appears (atau bypass working)

### Real-Time Telemetry
- [ ] Connect ESP32 dengan sensors active
- [ ] Dashboard status indicator: "Connected to ESP32" (hijau)
- [ ] Voltage/Current/Power chart updating setiap 1 detik
- [ ] GPS coordinates updating di map
- [ ] Speed calculation working (tidak stuck 0.0 km/h)
- [ ] Battery stats displaying correct values

### WebSocket Connections
- [ ] Browser console (F12): no WebSocket errors
- [ ] Socket.IO connected: `[Socket.IO] Connected to server`
- [ ] MQTT client connected: `[MQTT] Connected to broker`
- [ ] Real-time updates < 2 detik latency

### Multi-User Access
- [ ] Test dengan 5+ devices simultaneously:
  - [ ] Laptop pribadi
  - [ ] HP pribadi
  - [ ] Laptop teman
  - [ ] HP teman
  - [ ] Tablet/device lain
- [ ] Semua device terima data real-time synchronized
- [ ] No lag/delay signifikan
- [ ] Server CPU < 50% dengan 10 users: `pm2 monit`
- [ ] Memory usage < 1GB dengan 10 users

### Emergency Stop System
- [ ] Emergency button accessible dan visible
- [ ] Click button → confirmation modal muncul
- [ ] Confirm → countdown 5 detik
- [ ] ESP32 relay turns OFF (verify dengan multimeter/LED)
- [ ] Serial Monitor ESP32 shows "Relay: OFF"
- [ ] Dashboard shows success toast notification
- [ ] Recovery: reload dashboard atau manual reset

### GPS Tracking
- [ ] GPS fix acquired (ESP32 Serial: "GPS Fix: Yes")
- [ ] Map marker appears di dashboard
- [ ] Marker position updates saat ESP32 bergerak
- [ ] Flight path polyline drawn
- [ ] Speed calculation accurate (not 0.0 km/h)
- [ ] Auto-follow working (toggle dengan 'f' key)

### Performance Benchmarks
- [ ] Page load time: < 3 detik (test dengan Chrome DevTools)
- [ ] Chart FPS: > 30 fps (no lag/stutter)
- [ ] API response time: < 200ms (check Network tab)
- [ ] WebSocket ping: < 100ms
- [ ] Memory leak test: 30 menit continuous → memory stabil

### Load Testing (Optional)
- [ ] Apache Bench: `ab -n 1000 -c 10 https://swarnakasaiteratd.tech/`
- [ ] Requests per second: > 100 rps
- [ ] Failed requests: 0
- [ ] Server CPU < 80% during load

---

## 📅 1 Hari Sebelum Kompetisi

### Server Health
- [ ] VPS uptime: > 7 hari (`uptime`)
- [ ] Disk space: > 5GB free (`df -h`)
- [ ] Memory available: > 500MB (`free -h`)
- [ ] CPU idle: > 50% (`top`)
- [ ] No critical errors in logs: `pm2 logs uav-dashboard --err --lines 50`

### Application Status
- [ ] PM2 status: online, uptime > 24 hours
- [ ] PM2 restart count: < 5 (check `pm2 status`)
- [ ] Logs: no repeated error messages
- [ ] Health check script passing: `./health-check.sh`
- [ ] MQTT connection stable (no reconnect loops)

### Backup & Snapshot
- [ ] Database backup created:
  - [ ] `auth.db` → `auth-backup-YYYYMMDD.db`
  - [ ] `sessions.db` → `sessions-backup-YYYYMMDD.db`
- [ ] `.env` file backed up: `.env-backup-YYYYMMDD`
- [ ] Digital Ocean snapshot created: "pre-competition-YYYYMMDD"
- [ ] Backup downloaded ke laptop lokal (scp atau web download)

### Authentication
- [ ] Admin credentials tested: username/password working
- [ ] Bypass configured jika diminta juri (check `auth-middleware.js`)
- [ ] Session timeout: reasonable (not too short, default 24 hours OK)
- [ ] Login credentials documented dan printed untuk juri

### Network Testing
- [ ] Test dari venue WiFi (jika sudah ada akses)
- [ ] Test dari mobile network (4G/5G)
- [ ] Test dari home WiFi
- [ ] Verify domain accessible dari semua networks
- [ ] Check jika venue WiFi block WebSocket (test dengan HP 4G dulu)

### Documentation
- [ ] Login credentials untuk juri ditulis di kertas/doc
- [ ] URL dashboard: `https://swarnakasaiteratd.tech`
- [ ] Emergency contact (Anda) tersedia untuk troubleshooting
- [ ] Screenshot dashboard "healthy state" sebagai reference

---

## 🎯 Competition Day - Pagi Hari

### Pre-Flight Checks (2 Jam Sebelum Demo)

#### Server
- [ ] SSH ke VPS: `ssh deploy@swarnakasaiteratd.tech`
- [ ] PM2 status: `pm2 status` → all green
- [ ] PM2 monitoring: `pm2 monit` → CPU <20%, Memory <500MB
- [ ] Clear old logs: `pm2 flush uav-dashboard`
- [ ] Restart app fresh: `pm2 restart uav-dashboard`
- [ ] Wait 30 detik, verify status online
- [ ] Test URL: `curl https://swarnakasaiteratd.tech` → HTTP 200

#### Dashboard Access
- [ ] Open di browser: `https://swarnakasaiteratd.tech`
- [ ] Login (jika ada auth)
- [ ] Verify all UI elements loaded
- [ ] Check browser console: no errors (F12)
- [ ] Open di 2+ devices untuk test multi-user

#### ESP32 Setup
- [ ] Power ON ESP32
- [ ] Connect sensors: INA219, GPS module, relay
- [ ] Serial Monitor @ 115200: verify "Terhubung!" message
- [ ] Verify WiFi connected: SSID venue WiFi
- [ ] Verify MQTT connected: "Connected to MQTT broker"
- [ ] Verify publishing: "Tegangan: XX.XX V" every 1 second
- [ ] Wait for GPS fix: "GPS Fix: Yes" (bawa keluar ruangan jika indoor)

#### Integration Test
- [ ] Dashboard shows "Connected to ESP32" status
- [ ] Voltage/Current/Power chart updating real-time
- [ ] GPS marker muncul di map (jika GPS fix)
- [ ] Speed showing non-zero (jika GPS bergerak)
- [ ] Emergency button visible dan enabled

#### Pre-Demo Screenshots
- [ ] Screenshot dashboard dengan data real-time
- [ ] Screenshot PM2 status di VPS
- [ ] Screenshot ESP32 Serial Monitor
- [ ] Save sebagai bukti "working before demo"

#### Preparation
- [ ] Keep SSH session open di laptop kedua (for monitoring)
- [ ] Keep PM2 logs open: `pm2 logs uav-dashboard`
- [ ] Battery ESP32 fully charged
- [ ] Backup power bank ready
- [ ] Print login credentials untuk juri

---

## 🚨 During Demo - Monitoring

### Real-Time Monitoring (Laptop Backup)
- [ ] SSH session open: `pm2 logs uav-dashboard`
- [ ] Monitor connected clients count
- [ ] Watch for error messages
- [ ] Monitor CPU/Memory: `pm2 monit`

### Dashboard Pada Layar Presentasi
- [ ] Full screen mode (F11)
- [ ] Zoom level appropriate (100% atau sesuaikan)
- [ ] All cards visible (telemetry, map, charts)
- [ ] Emergency button highlighted (jika akan di-demo)

### ESP32 Status
- [ ] Serial Monitor open (secondary laptop/monitor)
- [ ] Verify continuous publishing (1Hz)
- [ ] Battery level sufficient
- [ ] Sensors reading normal values

### Juri Access
- [ ] Share URL: `https://swarnakasaiteratd.tech`
- [ ] Share credentials (jika perlu login)
- [ ] Verify juri dapat akses dari HP/laptop mereka
- [ ] Multiple juri accessing simultaneously → no lag

---

## ✅ Post-Demo Checklist

### After Successful Demo
- [ ] Thank juri untuk akses
- [ ] Keep dashboard online selama periode penilaian
- [ ] Monitor logs for any delayed errors
- [ ] Screenshot dashboard dengan "Connected" status sebagai bukti

### Cleanup (Setelah Kompetisi Selesai)
- [ ] Download all logs untuk archive: `pm2 logs uav-dashboard > demo-logs-KRTI2025.txt`
- [ ] Create final snapshot di Digital Ocean
- [ ] Backup databases: `auth.db`, `sessions.db`
- [ ] Download `.env` file (delete dari server setelah download)
- [ ] Decision: keep droplet (for portfolio) atau destroy (stop billing)

### Optional - Portfolio
- [ ] Keep dashboard online dengan dummy data (showcase)
- [ ] Add project description di landing page
- [ ] Screenshot/video untuk portfolio
- [ ] Add to GitHub README

---

## 🆘 Emergency Troubleshooting Reference

### Dashboard Tidak Bisa Diakses
```bash
# Check Nginx
sudo systemctl status nginx
sudo systemctl restart nginx

# Check PM2
pm2 status
pm2 restart uav-dashboard

# Check firewall
sudo ufw status

# Check logs
sudo tail -f /var/log/nginx/error.log
pm2 logs uav-dashboard --err
```

### WebSocket Tidak Connect
```bash
# Check browser console (F12)
# Error: "WebSocket connection failed"

# Check CORS in .env
cat .env | grep ALLOWED_ORIGINS
# Harus include: https://swarnakasaiteratd.tech

# Restart app
pm2 restart uav-dashboard
```

### MQTT Data Tidak Masuk
```bash
# Check MQTT connection di logs
pm2 logs uav-dashboard | grep MQTT

# Expected: "Connected to MQTT Broker"

# Check ESP32 Serial Monitor
# Expected: "Terhubung!" dan publishing messages

# Test manual subscribe
mqtt sub -h broker.hivemq.com -t 'awikwokgps' -v
```

### Emergency: Total Failure
```bash
# Nuclear option: Restore from snapshot
# Di Digital Ocean web dashboard:
# Droplets → uav-dashboard → Snapshots → Restore

# Estimated downtime: 5-10 menit
```

---

## 📞 Emergency Contact Plan

**Jika Ada Masalah Saat Demo**:

1. **Stay Calm** - Jangan panic
2. **Check Logs** - `pm2 logs uav-dashboard --err`
3. **Quick Restart** - `pm2 restart uav-dashboard`
4. **Verify Connection** - `curl https://swarnakasaiteratd.tech`
5. **Inform Juri** - "Sebentar, sedang troubleshooting..."

**Escalation Path**:
- Level 1 (< 1 min): PM2 restart
- Level 2 (< 2 min): Nginx restart
- Level 3 (< 5 min): Server reboot
- Level 4 (< 10 min): Restore snapshot

**Team Backup**:
- Main: `___________________` (nama, HP)
- Backup 1: `___________________` (nama, HP)
- Backup 2: `___________________` (nama, HP)

---

## 📊 Success Metrics

**Dashboard dianggap sukses jika**:
- ✅ Accessible via HTTPS tanpa error
- ✅ 10+ juri bisa akses simultaneously
- ✅ Real-time telemetry latency < 2 detik
- ✅ GPS tracking accurate dan smooth
- ✅ Emergency stop working reliably
- ✅ No crashes/errors selama demo (15-30 menit)
- ✅ Server uptime 100% selama periode kompetisi

---

**Print checklist ini dan bawa ke venue kompetisi!** 📋

Good luck! 🏆🚀

---

*Last Updated: 2025-10-08*  
*KRTI 2025 - Swarakarsa ITERA Technology Development*
