# 🚀 UAV Dashboard - Quick Command Reference
## Deployment & Maintenance Commands Cheat Sheet

---

## 📦 Initial Setup (Di VPS)

### SSH Connect
```bash
# Pertama kali
ssh root@YOUR_VPS_IP

# Setelah create user 'deploy'
ssh deploy@swarnakasaiteratd.tech
```

### System Update
```bash
sudo apt update && sudo apt upgrade -y
```

### Install Node.js 18 LTS
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node -v  # Verify: v18.x.x
```

### Install PM2
```bash
sudo npm install -g pm2
pm2 startup systemd  # Copy-paste command yang muncul
```

### Install Nginx
```bash
sudo apt install -y nginx
sudo systemctl enable nginx
```

### Configure Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

---

## 🔐 SSL Certificate (Let's Encrypt)

### Install Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### Get Certificate
```bash
sudo certbot --nginx -d swarnakasaiteratd.tech -d www.swarnakasaiteratd.tech
# Follow prompts, pilih option 2 (redirect HTTP to HTTPS)
```

### Test Auto-Renewal
```bash
sudo certbot renew --dry-run
```

### Check Certificate Status
```bash
sudo certbot certificates
```

### Manual Renew (jika perlu)
```bash
sudo certbot renew
sudo systemctl reload nginx
```

---

## 📁 Application Deployment

### Clone Repository
```bash
cd ~
git clone https://github.com/Arrsahzyy/KRTI-MQTT-TD-2025.git
cd KRTI-MQTT-TD-2025/DASHBOARD
```

### Install Dependencies
```bash
npm install --production
```

### Create .env File
```bash
# Copy dari example
cp .env.example .env

# Edit dengan nano
nano .env

# Generate secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Test Run
```bash
# Test manual
node server_fixed.js

# Should show: "Server running on http://localhost:3003"
# Press Ctrl+C to stop
```

---

## 🔄 PM2 Commands

### Start Application
```bash
pm2 start ecosystem.config.js --env production
```

### Check Status
```bash
pm2 status
```

### View Logs
```bash
# All logs
pm2 logs uav-dashboard

# Error logs only
pm2 logs uav-dashboard --err

# Output logs only
pm2 logs uav-dashboard --out

# Last 100 lines
pm2 logs uav-dashboard --lines 100

# Follow (real-time)
pm2 logs uav-dashboard -f
```

### Restart Application
```bash
pm2 restart uav-dashboard
```

### Stop Application
```bash
pm2 stop uav-dashboard
```

### Delete from PM2
```bash
pm2 delete uav-dashboard
```

### Save Process List
```bash
pm2 save
```

### Real-Time Monitoring
```bash
pm2 monit
```

### Show App Info
```bash
pm2 show uav-dashboard
```

### Flush Logs
```bash
pm2 flush uav-dashboard
```

### Reload (Zero-downtime)
```bash
pm2 reload uav-dashboard
```

---

## 🌐 Nginx Commands

### Test Configuration
```bash
sudo nginx -t
```

### Reload Configuration
```bash
sudo systemctl reload nginx
```

### Restart Nginx
```bash
sudo systemctl restart nginx
```

### Check Status
```bash
sudo systemctl status nginx
```

### View Error Logs
```bash
sudo tail -f /var/log/nginx/error.log
```

### View Access Logs
```bash
sudo tail -f /var/log/nginx/access.log
```

### Edit Site Configuration
```bash
sudo nano /etc/nginx/sites-available/uav-dashboard
```

### Enable Site
```bash
sudo ln -s /etc/nginx/sites-available/uav-dashboard /etc/nginx/sites-enabled/
```

### Disable Site
```bash
sudo rm /etc/nginx/sites-enabled/uav-dashboard
```

---

## 🔍 Monitoring & Debugging

### Check Disk Space
```bash
df -h
```

### Check Memory Usage
```bash
free -h
```

### Check CPU Usage
```bash
top
# Press 'q' to quit
```

### Check Running Processes
```bash
ps aux | grep node
```

### Check Port Usage
```bash
sudo netstat -tulpn | grep :3003
# Or
sudo lsof -i :3003
```

### Check System Logs
```bash
sudo journalctl -xe
```

### Check Nginx Logs
```bash
# Error logs
sudo tail -f /var/log/nginx/error.log

# Access logs
sudo tail -f /var/log/nginx/access.log

# Dashboard-specific logs
sudo tail -f /var/log/nginx/uav-dashboard-error.log
sudo tail -f /var/log/nginx/uav-dashboard-access.log
```

### Test HTTP Response
```bash
# Test local
curl http://localhost:3003

# Test with headers
curl -I http://localhost:3003

# Test HTTPS
curl https://swarnakasaiteratd.tech

# Test with verbose output
curl -v https://swarnakasaiteratd.tech
```

### Test WebSocket
```bash
# Install wscat
npm install -g wscat

# Test WebSocket connection
wscat -c wss://swarnakasaiteratd.tech/socket.io/?EIO=4&transport=websocket
```

---

## 🔧 Application Maintenance

### Update Code from Git
```bash
cd ~/KRTI-MQTT-TD-2025/DASHBOARD
git pull origin master
npm install --production
pm2 restart uav-dashboard
```

### View Current .env
```bash
cat .env
```

### Edit .env
```bash
nano .env
# After save, restart app
pm2 restart uav-dashboard
```

### Clear Application Logs
```bash
cd ~/KRTI-MQTT-TD-2025/DASHBOARD
rm -rf logs/*.log
pm2 flush uav-dashboard
```

### Backup Database
```bash
cd ~/KRTI-MQTT-TD-2025/DASHBOARD
cp auth.db ~/backups/auth-$(date +%Y%m%d).db
cp sessions.db ~/backups/sessions-$(date +%Y%m%d).db
```

---

## 📊 Performance Analysis

### PM2 Metrics
```bash
pm2 monit
```

### Detailed App Info
```bash
pm2 show uav-dashboard
```

### CPU & Memory Stats
```bash
pm2 list
```

### Generate PM2 Report
```bash
pm2 report
```

---

## 🚨 Emergency Commands

### Quick Restart Everything
```bash
pm2 restart uav-dashboard
sudo systemctl restart nginx
```

### Kill All Node Processes
```bash
pkill -f node
```

### Reboot Server
```bash
sudo reboot
```

### Check Application Health
```bash
# Run health check script
cd ~/KRTI-MQTT-TD-2025/DASHBOARD
chmod +x health-check.sh
./health-check.sh
```

---

## 🔥 Firewall Commands

### Check UFW Status
```bash
sudo ufw status verbose
```

### Allow Port
```bash
sudo ufw allow 3003/tcp
```

### Deny Port
```bash
sudo ufw deny 3003/tcp
```

### Delete Rule
```bash
sudo ufw delete allow 3003/tcp
```

### Disable Firewall (NOT RECOMMENDED)
```bash
sudo ufw disable
```

### Reset Firewall
```bash
sudo ufw reset
```

---

## 📦 Backup & Restore

### Create Backup Directory
```bash
mkdir -p ~/backups
```

### Full Application Backup
```bash
cd ~
tar -czf backups/dashboard-backup-$(date +%Y%m%d).tar.gz KRTI-MQTT-TD-2025/DASHBOARD
```

### Restore from Backup
```bash
cd ~
tar -xzf backups/dashboard-backup-YYYYMMDD.tar.gz
cd KRTI-MQTT-TD-2025/DASHBOARD
npm install --production
pm2 restart uav-dashboard
```

### Backup Nginx Config
```bash
sudo cp /etc/nginx/sites-available/uav-dashboard ~/backups/nginx-$(date +%Y%m%d).conf
```

---

## 🧪 Testing Commands

### Test MQTT Connection
```bash
# Install MQTT client
npm install -g mqtt

# Subscribe to topics
mqtt sub -h broker.hivemq.com -t 'awikwokgps' -t 'awikwoktegangan' -v

# Publish test message
mqtt pub -h broker.hivemq.com -t 'awikwokgps' -m '{"lat":-5.123,"lng":105.456}'
```

### Test API Endpoints
```bash
# Health check
curl https://swarnakasaiteratd.tech/health

# Telemetry data
curl https://swarnakasaiteratd.tech/api/telemetry

# MQTT status
curl https://swarnakasaiteratd.tech/api/mqtt/status
```

### Load Testing
```bash
# Install Apache Bench
sudo apt install -y apache2-utils

# Test 1000 requests, 10 concurrent
ab -n 1000 -c 10 https://swarnakasaiteratd.tech/
```

---

## 🔐 Security Commands

### Check Open Ports
```bash
sudo netstat -tulpn
```

### Check Failed Login Attempts
```bash
sudo journalctl -u ssh | grep "Failed password"
```

### Check Active Connections
```bash
sudo ss -tunap
```

### Install Fail2Ban (DDoS protection)
```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

---

## 📝 Logging & History

### View PM2 Startup Logs
```bash
pm2 startup
pm2 logs
```

### View System Boot Logs
```bash
sudo journalctl -b
```

### View SSH Login History
```bash
last -a
```

### View Command History
```bash
history
```

---

## 🎯 Quick Troubleshooting

### Dashboard Not Accessible
```bash
# 1. Check PM2
pm2 status

# 2. Check Nginx
sudo systemctl status nginx

# 3. Check firewall
sudo ufw status

# 4. Check logs
pm2 logs uav-dashboard --err
sudo tail -f /var/log/nginx/error.log
```

### High Memory Usage
```bash
# Check memory
free -h

# Restart PM2
pm2 restart uav-dashboard

# Clear cache
sync; echo 3 | sudo tee /proc/sys/vm/drop_caches
```

### Slow Performance
```bash
# Check CPU
top

# Check disk I/O
iostat

# Check running processes
ps aux --sort=-%mem | head -10
```

---

## 📞 Get Server Info

### Server IP
```bash
hostname -I
```

### Server Hostname
```bash
hostname
```

### OS Version
```bash
lsb_release -a
```

### Kernel Version
```bash
uname -r
```

### Uptime
```bash
uptime
```

---

## 💡 Pro Tips

### Create Aliases (Add to ~/.bashrc)
```bash
echo "alias pm2logs='pm2 logs uav-dashboard'" >> ~/.bashrc
echo "alias pm2status='pm2 status'" >> ~/.bashrc
echo "alias dashrestart='pm2 restart uav-dashboard && sudo systemctl reload nginx'" >> ~/.bashrc
source ~/.bashrc
```

### Auto-start PM2 on Reboot
```bash
pm2 startup
pm2 save
```

### Schedule Database Cleanup (Cron)
```bash
crontab -e
# Add line:
0 3 * * * cd ~/KRTI-MQTT-TD-2025/DASHBOARD && rm -rf logs/*.log && pm2 flush uav-dashboard
```

---

## 🆘 Emergency Contact Commands

### Quick Status Check (One-liner)
```bash
pm2 status && sudo systemctl status nginx && df -h && free -h
```

### Full Diagnostic Dump
```bash
echo "=== PM2 Status ===" && pm2 status && \
echo "=== Nginx Status ===" && sudo systemctl status nginx && \
echo "=== Disk Space ===" && df -h && \
echo "=== Memory ===" && free -h && \
echo "=== CPU Load ===" && uptime && \
echo "=== Recent Errors ===" && pm2 logs uav-dashboard --err --lines 10
```

### Save All Logs for Support
```bash
mkdir -p ~/troubleshooting-$(date +%Y%m%d)
pm2 logs uav-dashboard --lines 500 > ~/troubleshooting-$(date +%Y%m%d)/pm2-logs.txt
sudo cp /var/log/nginx/error.log ~/troubleshooting-$(date +%Y%m%d)/nginx-error.log
pm2 report > ~/troubleshooting-$(date +%Y%m%d)/pm2-report.txt
tar -czf ~/troubleshooting-$(date +%Y%m%d).tar.gz ~/troubleshooting-$(date +%Y%m%d)
```

---

**Print halaman ini dan simpan untuk referensi cepat!** 📄

*Last Updated: 2025-10-08*  
*KRTI 2025 - Quick Reference Guide*
