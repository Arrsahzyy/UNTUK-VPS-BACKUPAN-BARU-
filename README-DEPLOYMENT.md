# 🚀 UAV Dashboard - Production Deployment Package
## KRTI 2025 - Ready for swarnakasaiteratd.tech

---

## 📦 File-File Yang Telah Dibuat

Panduan deployment lengkap telah disiapkan dengan 5 file utama:

### 1️⃣ **PRODUCTION-DEPLOYMENT-GUIDE.md** (UTAMA)
📘 **Panduan deployment lengkap 8 fase** - dari setup Digital Ocean hingga testing akhir
- Fase 1: Setup Digital Ocean Droplet
- Fase 2: Konfigurasi DNS Domain
- Fase 3: Setup Server Environment
- Fase 4: Deploy Dashboard Code
- Fase 5: Setup SSL Certificate
- Fase 6: Configure Nginx Reverse Proxy
- Fase 7: Update ESP32 Firmware
- Fase 8: Testing & Verification
- **Troubleshooting guide lengkap**
- **Cost estimation & monitoring**

### 2️⃣ **quick-deploy.sh**
🔧 **Automation script** untuk setup awal server (1-click deployment)
- Auto-install Node.js, PM2, Nginx, Certbot
- Configure firewall (UFW)
- Clone repository & install dependencies
- Generate `.env` dengan secrets random
- Start application dengan PM2
- **Usage**: `chmod +x quick-deploy.sh && ./quick-deploy.sh`

### 3️⃣ **nginx-production.conf**
🌐 **Nginx configuration optimized** untuk WebSocket + MQTT
- HTTPS dengan SSL Let's Encrypt
- WebSocket upgrade headers (Socket.IO + MQTT)
- Gzip compression
- Security headers (HSTS, XSS protection, CSP)
- Rate limiting untuk API endpoints
- Static file caching
- Health check endpoint
- **Usage**: Copy ke `/etc/nginx/sites-available/uav-dashboard`

### 4️⃣ **health-check.sh**
🩺 **Health monitoring script** untuk cek status dashboard
- PM2 status & uptime
- HTTP/HTTPS accessibility
- SSL certificate validity
- Nginx status
- Disk space & memory usage
- Application logs (error detection)
- MQTT connection status
- **Usage**: `chmod +x health-check.sh && ./health-check.sh`

### 5️⃣ **PRE-DEPLOYMENT-CHECKLIST.md**
✅ **Checklist lengkap** untuk persiapan kompetisi
- Checklist 1 minggu sebelum
- Checklist 1 hari sebelum
- Checklist competition day (pagi hari)
- Monitoring during demo
- Post-demo cleanup
- **Print dan bawa ke venue!**

### 6️⃣ **QUICK-COMMANDS.md**
⚡ **Command reference** untuk maintenance harian
- SSH & system commands
- PM2 commands (start, stop, restart, logs)
- Nginx commands (reload, test, logs)
- Monitoring & debugging
- Emergency troubleshooting
- **Simpan untuk referensi cepat!**

---

## 🎯 Quick Start - Cara Deployment

### Step 1: Baca Panduan Utama
```bash
# Di laptop lokal (Windows)
cd "E:\PROJECT\UAV DASHBOARD LAST\DASHBOARD"
# Buka file ini di VSCode atau editor:
PRODUCTION-DEPLOYMENT-GUIDE.md
```

### Step 2: Buat Digital Ocean Droplet
- Login: https://cloud.digitalocean.com
- Create Droplet: Ubuntu 22.04 LTS, 2GB RAM, Singapore
- Catat IP Address: `___________________`

### Step 3: Point Domain ke IP
- Login ke .tech domain dashboard
- Add A Record: `@` → `YOUR_VPS_IP`
- Add A Record: `www` → `YOUR_VPS_IP`
- Wait 5-60 menit untuk DNS propagation

### Step 4: SSH ke VPS & Run Script
```bash
# SSH dari PowerShell (laptop)
ssh root@YOUR_VPS_IP

# Di VPS:
adduser deploy
usermod -aG sudo deploy
su - deploy

# Upload deployment files (pilih salah satu):

# Opsi A: Via Git (RECOMMENDED)
git clone https://github.com/Arrsahzyy/KRTI-MQTT-TD-2025.git
cd KRTI-MQTT-TD-2025/DASHBOARD
chmod +x quick-deploy.sh
./quick-deploy.sh

# Opsi B: Manual upload via SCP (dari laptop PowerShell)
cd "E:\PROJECT\UAV DASHBOARD LAST"
scp -r DASHBOARD deploy@YOUR_VPS_IP:~/
ssh deploy@YOUR_VPS_IP
cd ~/DASHBOARD
chmod +x quick-deploy.sh
./quick-deploy.sh
```

### Step 5: Setup SSL & Nginx
```bash
# Di VPS (setelah quick-deploy.sh selesai):

# 1. Setup SSL Certificate
sudo certbot --nginx -d swarnakasaiteratd.tech -d www.swarnakasaiteratd.tech
# Ikuti prompt, pilih option 2 (redirect HTTP to HTTPS)

# 2. Configure Nginx
sudo cp nginx-production.conf /etc/nginx/sites-available/uav-dashboard
sudo ln -s /etc/nginx/sites-available/uav-dashboard /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Remove default site
sudo nginx -t  # Test configuration
sudo systemctl reload nginx

# 3. Verify PM2 running
pm2 status
```

### Step 6: Test Dashboard
```bash
# Di browser (laptop/HP):
https://swarnakasaiteratd.tech

# Expected:
# ✅ HTTPS lock icon (hijau)
# ✅ Dashboard loaded
# ✅ Login page atau bypass working
```

### Step 7: Connect ESP32 & Test Real-Time
```bash
# 1. Power ON ESP32 dengan sensors
# 2. Serial Monitor @ 115200: "Terhubung!" ke MQTT
# 3. Dashboard: "Connected to ESP32" status
# 4. Chart updating setiap 1 detik
# 5. GPS tracking working
```

**DONE!** 🎉 Dashboard online dan accessible!

---

## 📋 Daily Maintenance Commands

### Check Status
```bash
ssh deploy@swarnakasaiteratd.tech
pm2 status
./health-check.sh
```

### View Logs
```bash
pm2 logs uav-dashboard
```

### Restart App
```bash
pm2 restart uav-dashboard
```

### Update Code
```bash
cd ~/KRTI-MQTT-TD-2025/DASHBOARD
git pull origin master
npm install --production
pm2 restart uav-dashboard
```

---

## 🆘 Emergency Troubleshooting

### Dashboard Down?
```bash
# 1. Check PM2
pm2 status
pm2 restart uav-dashboard

# 2. Check Nginx
sudo systemctl status nginx
sudo systemctl restart nginx

# 3. Check logs
pm2 logs uav-dashboard --err
sudo tail -f /var/log/nginx/error.log
```

### WebSocket Not Working?
```bash
# Check browser console (F12)
# Should see: [Socket.IO] Connected to server

# Check .env CORS
cat .env | grep ALLOWED_ORIGINS
# Must include: https://swarnakasaiteratd.tech

# Restart app
pm2 restart uav-dashboard
```

### MQTT Not Receiving Data?
```bash
# Check MQTT connection
pm2 logs uav-dashboard | grep MQTT
# Expected: "Connected to MQTT Broker"

# Check ESP32 Serial Monitor
# Expected: "Tegangan : XX.XX V" every 1 second
```

---

## 📊 Resources Yang Anda Miliki

### Digital Ocean Credit
- **$200 total credit** (GitHub Student Pack)
- **Monthly cost**: ~$12/month (2GB droplet)
- **Duration**: 15+ bulan gratis hosting! 🎉

### Domain
- **Domain**: `swarnakasaiteratd.tech`
- **Registrar**: .tech domain
- **SSL**: Let's Encrypt (gratis, auto-renew)

### Application Stack
- **Backend**: Node.js 18 LTS + Express
- **Frontend**: Vanilla JS (no build step required)
- **Real-time**: Socket.IO + MQTT.js
- **Process Manager**: PM2
- **Web Server**: Nginx reverse proxy
- **Database**: SQLite (auth.db, sessions.db)

---

## ✅ Success Criteria

Dashboard deployment berhasil jika:

- ✅ **Accessibility**: `https://swarnakasaiteratd.tech` accessible dari 10+ devices
- ✅ **SSL**: HTTPS lock icon (hijau), no certificate warnings
- ✅ **Multi-User**: 10+ juri bisa akses simultaneously tanpa lag
- ✅ **Real-Time**: Telemetry latency < 2 detik
- ✅ **GPS Tracking**: Map updating smooth setiap 1 detik
- ✅ **Emergency Stop**: Button trigger relay OFF di ESP32
- ✅ **Charts**: Voltage/Current/Power updating tanpa flicker
- ✅ **Uptime**: Server running 24/7 tanpa downtime
- ✅ **Performance**: CPU <50%, Memory <1GB dengan 10 users

---

## 🎓 Important Notes

### ESP32 Firmware - TIDAK PERLU DIUBAH!
**PENTING**: HiveMQ broker adalah **public broker**, jadi ESP32 firmware **TIDAK PERLU diubah sama sekali** untuk production deployment!

Yang perlu di-update:
- WiFi credentials (lines 11-12 di `sodiq.ino`) → WiFi venue kompetisi
- MQTT broker & topics → **TETAP SAMA** (sudah correct)

### MQTT Architecture
```
ESP32 (WiFi venue) 
  ↓ publish (1Hz)
HiveMQ Public Broker (wss://broker.hivemq.com:8884/mqtt)
  ↓ subscribe
Dashboard Server (Digital Ocean VPS - Singapore)
  ↓ broadcast (Socket.IO)
Multiple Clients (Juri laptops/HPs - Venue WiFi/4G)
```

**Advantage**: ESP32 dan Dashboard TIDAK perlu di network yang sama! Bisa beda WiFi, beda lokasi, tetap berfungsi via HiveMQ cloud broker.

### Security Considerations
- **Authentication**: Sudah ada auth system (bypass jika diminta juri)
- **HTTPS**: Wajib untuk WebSocket MQTT
- **Rate Limiting**: Protect dari spam/DDoS
- **Firewall**: UFW configured (only port 22, 80, 443)
- **Secrets**: `.env` dengan random JWT_SECRET & SESSION_SECRET

### Performance Optimization
- **Nginx**: Gzip compression, static file caching
- **PM2**: Auto-restart on crash, memory limit 1GB
- **Chart Updates**: Throttled 1Hz (match ESP32 publish rate)
- **Data Retention**: 2000 points max (auto-cleanup old data)

---

## 📞 Support & Contacts

### Documentation Files (Baca Ini!)
1. **PRODUCTION-DEPLOYMENT-GUIDE.md** - Panduan lengkap deployment
2. **PRE-DEPLOYMENT-CHECKLIST.md** - Checklist sebelum demo
3. **QUICK-COMMANDS.md** - Command reference untuk maintenance
4. **quick-deploy.sh** - Automation script setup awal
5. **health-check.sh** - Monitoring script
6. **nginx-production.conf** - Nginx configuration optimized

### Online Resources
- Digital Ocean Docs: https://docs.digitalocean.com
- PM2 Docs: https://pm2.keymetrics.io/docs
- Nginx Docs: https://nginx.org/en/docs
- Let's Encrypt: https://letsencrypt.org/docs

### Troubleshooting
- Jika ada error, **BACA LOGS**: `pm2 logs uav-dashboard --err`
- Check browser console (F12) untuk WebSocket errors
- Run health check: `./health-check.sh`
- Refer to **PRODUCTION-DEPLOYMENT-GUIDE.md** FASE 8 (Troubleshooting)

---

## 🏆 Ready for KRTI 2025!

**Dengan panduan ini, Anda memiliki**:
- ✅ Production-ready deployment strategy
- ✅ Automated setup scripts
- ✅ Comprehensive monitoring tools
- ✅ Emergency troubleshooting guides
- ✅ Pre-competition checklists
- ✅ 15+ bulan hosting gratis (DO credit)

**Next Steps**:
1. Baca **PRODUCTION-DEPLOYMENT-GUIDE.md** secara lengkap
2. Execute deployment (estimated 2-3 jam)
3. Test dengan 10+ devices
4. Follow **PRE-DEPLOYMENT-CHECKLIST.md** 1 minggu sebelum kompetisi
5. Siap untuk demo! 🚀

**Good luck untuk KRTI 2025!** 🏆

---

## 📝 Changelog

### 2025-10-08 - Initial Deployment Package
- Created comprehensive deployment guide (8 phases)
- Added automation scripts (quick-deploy.sh, health-check.sh)
- Created Nginx production configuration
- Added pre-deployment checklist
- Added quick command reference
- Ready for production deployment to swarnakasaiteratd.tech

---

*Created by: GitHub Copilot AI Assistant*  
*Project: UAV Dashboard KRTI 2025*  
*Team: Swarakarsa ITERA Technology Development*  
*Domain: swarnakasaiteratd.tech*  
*Hosting: Digital Ocean (GitHub Student Pack - $200 credit)*
