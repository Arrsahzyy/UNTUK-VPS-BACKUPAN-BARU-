# 🚀 Deployment Guide - UAV Dashboard KRTI 2025
**Complete Step-by-Step Guide untuk Deploy Dashboard dengan Authentication**

---

## 📋 **Table of Contents**
1. [Prerequisites](#prerequisites)
2. [Local Testing](#local-testing)
3. [VPS Deployment (Recommended)](#vps-deployment)
4. [Cloud Platform Deployment (Alternative)](#cloud-platform-deployment)
5. [Domain & SSL Setup](#domain--ssl-setup)
6. [ESP32 Configuration](#esp32-configuration)
7. [Security Checklist](#security-checklist)
8. [Troubleshooting](#troubleshooting)

---

## 🔧 **Prerequisites**

### **Required Software**
- Node.js v16+ dan NPM v8+
- Git
- PM2 (untuk production)
- Nginx (untuk reverse proxy)

### **Accounts Needed**
- [ ] VPS Account (DigitalOcean, Vultr, atau Linode)
- [ ] Domain Name (Namecheap, Cloudflare, atau GoDaddy)
- [ ] HiveMQ Cloud Account (gratis) atau broker MQTT lain

### **Default Login Credentials**
```
Username: admin
Password: admin123

Bypass Code: KRTI2025-JUDGE
```
⚠️ **PENTING: Ganti password setelah deployment pertama!**

---

## 🏠 **Local Testing**

### **1. Install Dependencies**
```powershell
cd "E:\PROJECT\UAV DASHBOARD LAST\DASHBOARD"
npm install
```

### **2. Create Environment File**
```powershell
cp .env.example .env
```

Edit `.env` file:
```bash
NODE_ENV=development
PORT=3003
SESSION_SECRET=local-testing-secret-key-min-32-chars
ALLOWED_ORIGINS=http://localhost:3003,http://127.0.0.1:3003
MQTT_ENABLED=true
```

### **3. Start Server**
```powershell
npm start
# atau untuk development dengan auto-reload:
npm run dev
```

### **4. Test Authentication**
1. Buka browser: `http://localhost:3003`
2. Akan redirect ke `http://localhost:3003/login.html`
3. **Test Login Standard**:
   - Username: `admin`
   - Password: `admin123`
   - Klik "Login"
4. **Test Bypass Code**:
   - Switch ke tab "Bypass Code"
   - Code: `KRTI2025-JUDGE`
   - Klik "Akses Dashboard"
5. Dashboard harus terbuka dan menampilkan data real-time
6. Test logout button di header (icon logout merah)

### **5. Create New Users (Admin Only)**
```bash
# Via REST API
curl -X POST http://localhost:3003/api/auth/register \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "username": "juri1",
    "password": "password123",
    "fullName": "Dewan Juri 1",
    "role": "viewer"
  }'
```

### **6. Create New Bypass Codes (Admin Only)**
```bash
curl -X POST http://localhost:3003/api/auth/bypass-codes \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "code": "KRTI2025-JURI-001",
    "description": "Bypass code untuk Juri 1",
    "maxUsage": 10
  }'
```

---

## 🌐 **VPS Deployment (Recommended for KRTI)**

### **Step 1: Choose VPS Provider**

**Rekomendasi:**
- **DigitalOcean** - $6/bulan (1GB RAM, 1 vCPU) - **BEST FOR BEGINNERS**
- **Vultr** - $5/bulan (1GB RAM, 1 vCPU)
- **Linode** - $5/bulan (1GB RAM, 1 vCPU)

**Specs Minimum:**
- 1GB RAM
- 1 vCPU
- 25GB SSD
- Ubuntu 22.04 LTS

### **Step 2: Initial VPS Setup**

#### **2.1. SSH ke VPS**
```bash
ssh root@your-server-ip
```

#### **2.2. Create Deploy User**
```bash
# Create user
adduser deploy
usermod -aG sudo deploy

# Setup SSH for deploy user
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# Switch to deploy user
su - deploy
```

#### **2.3. Install Node.js**
```bash
# Install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc

# Install Node.js LTS
nvm install --lts
nvm use --lts
node --version  # Should show v18.x or v20.x
npm --version
```

#### **2.4. Install PM2**
```bash
npm install -g pm2
pm2 startup systemd
# Copy and run the command it outputs
```

#### **2.5. Install Nginx**
```bash
sudo apt update
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

### **Step 3: Deploy Application**

#### **3.1. Clone Repository**
```bash
cd ~
git clone https://github.com/Arrsahzyy/TD-OTW-PADANG.git uav-dashboard
cd uav-dashboard/DASHBOARD
```

#### **3.2. Install Dependencies**
```bash
npm install --production
```

#### **3.3. Create Production Environment**
```bash
cp .env.example .env
nano .env
```

**Edit `.env` for Production:**
```bash
NODE_ENV=production
PORT=3003

# CHANGE THESE SECRETS!
SESSION_SECRET=KRTI2025-super-secret-session-key-change-this-min-32-chars-xyz123
JWT_SECRET=KRTI2025-jwt-secret-key-change-this-min-32-chars-abc789

# Add your domain
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

MQTT_ENABLED=true
MQTT_BROKER=wss://broker.hivemq.com:8884/mqtt

RATE_LIMIT_MAX=100
MAX_CONNECTIONS_PER_IP=10
```

**Generate Secure Secrets:**
```bash
# Generate random secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### **3.4. Create Logs Directory**
```bash
mkdir -p logs
```

#### **3.5. Start with PM2**
```bash
pm2 start ecosystem.config.js --env production
pm2 save
pm2 list
```

**Check Logs:**
```bash
pm2 logs uav-dashboard
pm2 monit  # Real-time monitoring
```

### **Step 4: Configure Nginx Reverse Proxy**

#### **4.1. Create Nginx Config**
```bash
sudo nano /etc/nginx/sites-available/uav-dashboard
```

**Paste this configuration:**
```nginx
# Upstream untuk Node.js server
upstream nodejs_backend {
    server 127.0.0.1:3003;
    keepalive 64;
}

server {
    listen 80;
    listen [::]:80;
    server_name yourdomain.com www.yourdomain.com;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Max upload size
    client_max_body_size 10M;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;

    # Proxy settings
    location / {
        proxy_pass http://nodejs_backend;
        proxy_http_version 1.1;
        
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts for long-polling
        proxy_read_timeout 90s;
        proxy_send_timeout 90s;
    }

    # Socket.IO WebSocket support
    location /socket.io/ {
        proxy_pass http://nodejs_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # WebSocket timeouts
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }

    # Static files caching
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://nodejs_backend;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }

    # Health check endpoint (no auth required)
    location /api/health {
        proxy_pass http://nodejs_backend;
        access_log off;
    }
}
```

#### **4.2. Enable Site**
```bash
sudo ln -s /etc/nginx/sites-available/uav-dashboard /etc/nginx/sites-enabled/
sudo nginx -t  # Test configuration
sudo systemctl reload nginx
```

#### **4.3. Configure Firewall**
```bash
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw status
```

---

## 🔐 **Domain & SSL Setup**

### **Step 1: Configure Domain DNS**

Di dashboard domain provider (Namecheap/Cloudflare):

**A Records:**
```
Type: A
Host: @
Value: your-vps-ip-address
TTL: Automatic

Type: A
Host: www
Value: your-vps-ip-address
TTL: Automatic
```

**Wait 5-60 minutes for DNS propagation.**

**Check DNS:**
```bash
nslookup yourdomain.com
ping yourdomain.com
```

### **Step 2: Install SSL Certificate (Let's Encrypt)**

#### **2.1. Install Certbot**
```bash
sudo apt install certbot python3-certbot-nginx -y
```

#### **2.2. Obtain SSL Certificate**
```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

**Follow prompts:**
- Enter email address
- Agree to terms
- Choose whether to redirect HTTP to HTTPS (recommended: Yes)

#### **2.3. Test SSL**
Visit `https://yourdomain.com` - should show secure connection.

#### **2.4. Auto-Renewal**
```bash
sudo certbot renew --dry-run  # Test renewal
sudo systemctl status certbot.timer  # Check auto-renewal timer
```

### **Step 3: Update .env for HTTPS**
```bash
cd ~/uav-dashboard/DASHBOARD
nano .env
```

Update ALLOWED_ORIGINS:
```bash
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

Restart PM2:
```bash
pm2 restart uav-dashboard
```

---

## 📡 **ESP32 Configuration**

### **Update ESP32 untuk Production**

Edit `sodiq/sodiq.ino`:

```cpp
// TIDAK PERLU DIUBAH - ESP32 tetap publish ke HiveMQ broker
// Server VPS akan subscribe ke topics yang sama
const char* mqtt_server = "broker.hivemq.com";
const int mqtt_port = 1883;

// Topics tetap sama
const char* topic_gps = "awikwokgps";
const char* topic_voltage = "awikwoktegangan";
const char* topic_current = "awikwokarus";
const char* topic_power = "awikwokdaya";
const char* topic_relay = "awikwokrelay";
const char* topic_emergency = "awikwokemergency";
const char* topic_speed = "awikwokkecepatan";
```

**ESP32 tidak perlu tahu tentang server VPS!** Server yang subscribe ke MQTT broker.

---

## ✅ **Security Checklist**

### **Before Going Live:**

- [ ] Change default admin password
  ```bash
  # Via login.html atau API
  curl -X POST https://yourdomain.com/api/auth/change-password
  ```

- [ ] Generate strong SESSION_SECRET and JWT_SECRET
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

- [ ] Update ALLOWED_ORIGINS in .env
- [ ] Enable HTTPS (SSL certificate installed)
- [ ] Configure firewall (UFW)
- [ ] Set up PM2 monitoring
  ```bash
  pm2 install pm2-logrotate
  pm2 set pm2-logrotate:max_size 10M
  ```

- [ ] Create backup bypass codes for juri
- [ ] Test from multiple devices
- [ ] Monitor logs for errors
  ```bash
  pm2 logs uav-dashboard --lines 100
  ```

### **Regular Maintenance:**

- [ ] Check SSL certificate expiry
  ```bash
  sudo certbot certificates
  ```

- [ ] Monitor server resources
  ```bash
  pm2 monit
  htop
  ```

- [ ] Review login history (admin dashboard)
- [ ] Backup database files
  ```bash
  cp ~/uav-dashboard/DASHBOARD/auth.db ~/backups/auth-$(date +%Y%m%d).db
  ```

---

## 🚨 **Troubleshooting**

### **Dashboard tidak bisa diakses**
```bash
# Check PM2 status
pm2 status
pm2 logs uav-dashboard

# Check Nginx
sudo nginx -t
sudo systemctl status nginx

# Check port 3003
sudo netstat -tulpn | grep 3003
```

### **MQTT connection failed**
```bash
# Check MQTT broker reachability
ping broker.hivemq.com

# Test MQTT connection
npm install -g mqtt
mqtt pub -h broker.hivemq.com -p 1883 -t test/topic -m "test message"
```

### **Login tidak berfungsi**
```bash
# Check database file
ls -lh ~/uav-dashboard/DASHBOARD/auth.db
ls -lh ~/uav-dashboard/DASHBOARD/sessions.db

# Check logs
pm2 logs uav-dashboard | grep -i auth
```

### **ESP32 data tidak masuk**
1. Check ESP32 Serial Monitor - apakah publish berhasil?
2. Check server logs untuk MQTT connection:
   ```bash
   pm2 logs uav-dashboard | grep -i mqtt
   ```
3. Test direct MQTT subscription:
   ```bash
   mqtt sub -h broker.hivemq.com -p 1883 -t "awikwok#"
   ```

### **Session logout otomatis**
Edit `.env`:
```bash
# Increase session duration (default 24 hours)
# Edit auth-db.js or server_fixed.js session config
# cookie.maxAge = 7 * 24 * 60 * 60 * 1000 // 7 days
```

---

## 📊 **Monitoring & Maintenance**

### **PM2 Commands**
```bash
pm2 list              # List all processes
pm2 logs uav-dashboard # View logs
pm2 monit             # Monitor CPU/Memory
pm2 restart uav-dashboard  # Restart app
pm2 stop uav-dashboard     # Stop app
pm2 delete uav-dashboard   # Remove from PM2
```

### **System Monitoring**
```bash
# Check disk space
df -h

# Check memory
free -m

# Check CPU
top
htop

# Check network
sudo iftop
```

### **Log Management**
```bash
# View logs
tail -f ~/uav-dashboard/DASHBOARD/logs/out.log
tail -f ~/uav-dashboard/DASHBOARD/logs/error.log

# Rotate logs manually
pm2 flush
```

---

## 🎯 **Access URLs**

**Production:**
- Dashboard: `https://yourdomain.com`
- Login: `https://yourdomain.com/login.html`
- Health Check: `https://yourdomain.com/api/health`
- MQTT Status: `https://yourdomain.com/api/mqtt/status` (requires login)

**Local Testing:**
- Dashboard: `http://localhost:3003`
- Login: `http://localhost:3003/login.html`

---

## 📞 **Support**

**Issues? Check:**
1. PM2 logs: `pm2 logs uav-dashboard`
2. Nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. System logs: `journalctl -xe`

**Contact:**
- GitHub Issues: https://github.com/Arrsahzyy/TD-OTW-PADANG/issues
- Team: Swarakarsa ITERA Technology Development

---

**Good luck with deployment! 🚀**

*Last updated: October 2025 - KRTI 2025 Preparation*
