# 🔐 Authentication System Documentation
**UAV Dashboard KRTI 2025 - Login & Security Implementation**

---

## 📚 **Overview**

Sistem authentication telah berhasil ditambahkan ke UAV Dashboard dengan fitur:

### ✅ **Features Implemented**
1. **Login System** - Username & password authentication dengan bcrypt hashing
2. **Bypass Code System** - Kode unik untuk akses langsung (ideal untuk dewan juri)
3. **Session Management** - Express-session dengan SQLite storage
4. **Route Protection** - Middleware untuk protect dashboard & API endpoints
5. **User Management** - Admin panel untuk manage users & bypass codes
6. **Login History** - Audit trail untuk semua login attempts
7. **Logout Functionality** - Secure logout dengan session destroy

---

## 🔑 **Default Credentials**

### **Admin Account**
```
Username: admin
Password: admin123
```
⚠️ **CRITICAL: Change this password immediately after first login!**

### **Bypass Code** (untuk Dewan Juri)
```
Code: KRTI2025-JUDGE
```
💡 **Usage**: Masukkan code ini di tab "Bypass Code" pada login page untuk akses langsung tanpa registrasi.

---

## 🏗️ **System Architecture**

### **Files Created/Modified**

#### **New Files:**
- `auth-db.js` - SQLite database management untuk users, bypass codes, dan login history
- `auth-middleware.js` - Authentication middleware (requireAuth, requireAdmin, checkAuth)
- `login.html` - Beautiful login page dengan dual login modes
- `ecosystem.config.js` - PM2 configuration untuk production deployment
- `DEPLOYMENT-GUIDE.md` - Complete deployment guide (local & production)
- `.env.example` - Environment variables template (updated dengan SESSION_SECRET)
- `AUTH-SYSTEM-DOCS.md` - This file

#### **Modified Files:**
- `server_fixed.js` - Added session middleware, auth routes, dan protected endpoints
- `index.html` - Added logout button di header
- `style.css` - Added logout button styling
- `package.json` - Added dependencies (express-session, bcryptjs, better-sqlite3, etc.)

#### **Database Files** (Auto-generated):
- `auth.db` - User credentials & bypass codes database
- `sessions.db` - Session storage database

---

## 🔐 **Authentication Flow**

### **Standard Login Flow**
```
1. User visits http://localhost:3003
2. Server checks session → NOT authenticated
3. Redirect to /login.html
4. User enters username & password
5. POST /api/auth/login → Verify credentials
6. Create session → Set session cookie
7. Redirect to / (dashboard)
8. Dashboard loads with real-time telemetry
```

### **Bypass Code Flow**
```
1. Dewan Juri visits http://localhost:3003/login.html
2. Switch to "Bypass Code" tab
3. Enter bypass code (KRTI2025-JUDGE)
4. POST /api/auth/bypass → Verify code
5. Create bypass session → Set session cookie
6. Redirect to / (dashboard)
7. Dashboard loads dengan access level 'viewer'
```

### **Session Management**
- **Duration**: 24 hours (configurable)
- **Storage**: SQLite database (`sessions.db`)
- **Cookie Name**: `uav.session.id`
- **Security**: HttpOnly, SameSite=lax, Secure (in production)

---

## 🛡️ **Protected Routes**

### **Public Routes** (No authentication required):
- `GET /login.html` - Login page
- `GET /api/auth/status` - Check authentication status
- `POST /api/auth/login` - Standard login
- `POST /api/auth/bypass` - Bypass code login
- `GET /api/health` - Health check (for monitoring)

### **Protected Routes** (Requires authentication):
- `GET /` - Main dashboard
- `GET /api/telemetry` - Get telemetry data
- `GET /api/stats` - System statistics
- `GET /api/mqtt/status` - MQTT connection status
- `POST /api/command` - Send commands to ESP32
- `POST /api/mqtt/emergency` - Emergency stop
- `POST /api/auth/logout` - Logout

### **Admin-Only Routes** (Requires admin role):
- `POST /api/auth/register` - Register new user
- `GET /api/auth/users` - List all users
- `GET /api/auth/history` - Login history
- `POST /api/auth/bypass-codes` - Create new bypass code
- `GET /api/auth/bypass-codes` - List all bypass codes

---

## 👤 **User Management**

### **Register New User** (Admin Only)
```bash
curl -X POST http://localhost:3003/api/auth/register \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "username": "juri1",
    "password": "SecurePass123!",
    "fullName": "Dewan Juri 1",
    "role": "viewer"
  }'
```

**Available Roles:**
- `admin` - Full access including user management
- `viewer` - Dashboard access only (untuk dewan juri)

### **List All Users** (Admin Only)
```bash
curl http://localhost:3003/api/auth/users -b cookies.txt
```

### **View Login History** (Admin Only)
```bash
curl http://localhost:3003/api/auth/history?limit=50 -b cookies.txt
```

---

## 🎫 **Bypass Code Management**

### **Create New Bypass Code** (Admin Only)
```bash
curl -X POST http://localhost:3003/api/auth/bypass-codes \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "code": "KRTI2025-JURI-001",
    "description": "Bypass code untuk Juri Teknis",
    "maxUsage": 10,
    "expiresAt": "2025-12-31T23:59:59Z"
  }'
```

**Parameters:**
- `code` (optional) - Custom code, jika kosong akan auto-generate
- `description` - Deskripsi untuk apa code ini
- `maxUsage` (optional) - Maksimal berapa kali code bisa digunakan
- `expiresAt` (optional) - Tanggal expiry (ISO 8601 format)

### **List All Bypass Codes** (Admin Only)
```bash
curl http://localhost:3003/api/auth/bypass-codes -b cookies.txt
```

### **Deactivate Bypass Code** (Admin Only)
Use admin panel or direct database query.

---

## 🧪 **Testing Instructions**

### **Local Testing**
1. **Start Server:**
   ```bash
   cd "E:\PROJECT\UAV DASHBOARD LAST\DASHBOARD"
   npm start
   ```

2. **Test Standard Login:**
   - Open browser: `http://localhost:3003`
   - Should redirect to `/login.html`
   - Username: `admin`, Password: `admin123`
   - Click "Login"
   - Should redirect to dashboard

3. **Test Bypass Code:**
   - Go to `http://localhost:3003/login.html`
   - Click "Bypass Code" tab
   - Enter: `KRTI2025-JUDGE`
   - Click "Akses Dashboard"
   - Should redirect to dashboard

4. **Test Logout:**
   - On dashboard, click logout button (top right, red icon)
   - Confirm logout
   - Should redirect to login page

5. **Test Session Persistence:**
   - Login to dashboard
   - Close browser
   - Open browser again → `http://localhost:3003`
   - Should still be logged in (session valid for 24 hours)

6. **Test Protected Routes:**
   ```bash
   # Without login - should return 401 or redirect
   curl http://localhost:3003/api/telemetry
   
   # With session - should return data
   curl http://localhost:3003/api/telemetry -b cookies.txt
   ```

---

## 🚀 **Production Deployment**

Lihat **[DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md)** untuk complete deployment instructions.

### **Quick Production Checklist:**
- [ ] Change `SESSION_SECRET` in `.env`
- [ ] Change `JWT_SECRET` in `.env`
- [ ] Change default admin password
- [ ] Update `ALLOWED_ORIGINS` dengan production domain
- [ ] Enable HTTPS (SSL certificate)
- [ ] Configure firewall
- [ ] Setup PM2 auto-restart
- [ ] Test from multiple devices
- [ ] Monitor logs

---

## 🔒 **Security Best Practices**

### **Implemented Security Features:**
1. **Password Hashing** - Bcrypt dengan salt rounds = 10
2. **Session Security** - HttpOnly cookies, SameSite protection
3. **CORS Whitelist** - Only allowed origins can access API
4. **Rate Limiting** - Protect against brute force attacks
5. **Input Validation** - Joi schema validation untuk all inputs
6. **Audit Logging** - All login attempts logged dengan IP & user agent
7. **SQL Injection Protection** - Parameterized queries (SQLite prepared statements)

### **Recommendations:**
1. **Change Default Credentials** immediately after deployment
2. **Use Strong Passwords** - Minimum 12 characters, mix of upper/lower/numbers/symbols
3. **Rotate Bypass Codes** - Change bypass codes periodically
4. **Monitor Login History** - Check for suspicious login attempts
5. **Enable HTTPS** in production - Let's Encrypt SSL (gratis)
6. **Backup Database** regularly:
   ```bash
   cp auth.db backups/auth-$(date +%Y%m%d).db
   ```

---

## 📊 **Database Schema**

### **Users Table**
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,  -- bcrypt hashed
    full_name TEXT,
    role TEXT DEFAULT 'viewer',  -- 'admin' or 'viewer'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    is_active INTEGER DEFAULT 1
)
```

### **Bypass Codes Table**
```sql
CREATE TABLE bypass_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME,
    is_active INTEGER DEFAULT 1,
    usage_count INTEGER DEFAULT 0,
    max_usage INTEGER DEFAULT NULL
)
```

### **Login History Table**
```sql
CREATE TABLE login_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT,
    login_type TEXT,  -- 'standard' or 'bypass'
    ip_address TEXT,
    user_agent TEXT,
    success INTEGER,  -- 1 = success, 0 = failed
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
)
```

---

## 🐛 **Troubleshooting**

### **"Login tidak berfungsi"**
```bash
# Check database exists
ls -lh auth.db sessions.db

# Check server logs
npm start

# Verify auth database initialized
sqlite3 auth.db "SELECT * FROM users;"
```

### **"Session logout otomatis"**
- Check session cookie duration in `server_fixed.js`
- Verify browser allows cookies
- Check if HTTPS is enforced but site uses HTTP

### **"Bypass code tidak diterima"**
```bash
# Check bypass code in database
sqlite3 auth.db "SELECT * FROM bypass_codes WHERE code='KRTI2025-JUDGE';"

# Check if code is active and not expired
```

### **"Cannot create admin user"**
```bash
# Delete existing databases and restart
rm auth.db sessions.db
npm start
```

---

## 📞 **API Reference**

### **Authentication Endpoints**

#### **POST /api/auth/login**
Login with username & password.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "user": {
    "username": "admin",
    "fullName": "Administrator",
    "role": "admin"
  }
}
```

#### **POST /api/auth/bypass**
Login with bypass code.

**Request:**
```json
{
  "code": "KRTI2025-JUDGE"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Akses disetujui",
  "description": "Bypass code untuk Dewan Juri KRTI 2025"
}
```

#### **GET /api/auth/status**
Check current authentication status.

**Response:**
```json
{
  "authenticated": true,
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin",
    "bypassCode": false
  }
}
```

#### **POST /api/auth/logout**
Logout and destroy session.

**Response:**
```json
{
  "success": true,
  "message": "Logout berhasil"
}
```

---

## 📝 **Changelog**

### **Version 1.0.0** - October 2025
- ✅ Initial authentication system implementation
- ✅ Login page dengan beautiful UI (Navy & Gold theme)
- ✅ Dual login mode (Standard & Bypass Code)
- ✅ SQLite database untuk user management
- ✅ Session management dengan express-session
- ✅ Route protection middleware
- ✅ Admin panel untuk user management
- ✅ Login history & audit trail
- ✅ Logout functionality
- ✅ Production-ready deployment configuration
- ✅ Comprehensive documentation

---

## 🎓 **For Developers**

### **Adding New Protected Routes**
```javascript
// In server_fixed.js
app.get('/api/your-new-route', requireAuth, async (req, res) => {
    // Your code here
    // req.session contains user info
    const username = req.session.username;
    const role = req.session.role;
});
```

### **Adding Admin-Only Routes**
```javascript
app.post('/api/admin-action', requireAdmin, async (req, res) => {
    // Only admin can access this
});
```

### **Accessing User Info in Routes**
```javascript
app.get('/api/example', requireAuth, (req, res) => {
    // User info available in session
    const user = {
        id: req.session.userId,
        username: req.session.username,
        role: req.session.role,
        isAdmin: req.session.role === 'admin',
        isBypass: !!req.session.bypassCode
    };
    res.json({ user });
});
```

---

## 📧 **Contact & Support**

**Team**: Swarakarsa ITERA Technology Development Team  
**Competition**: KRTI 2025  
**GitHub**: https://github.com/Arrsahzyy/TD-OTW-PADANG

---

**Last Updated**: October 7, 2025  
**Status**: ✅ Production Ready
