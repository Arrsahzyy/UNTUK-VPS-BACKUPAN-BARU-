/**
 * Authentication Database Module
 * SQLite database untuk user management dan bypass codes
 * KRTI 2025 - UAV Dashboard
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class AuthDatabase {
    constructor(dbPath = path.resolve(__dirname, 'auth.db')) {
        try {
            // Pastikan folder induk ada (aman walau sekarang file di root)
            const dir = path.dirname(dbPath);
            fs.mkdirSync(dir, { recursive: true });

            // Buka DB dengan opsi yang lebih toleran terhadap lock/timeout
            this.db = new Database(dbPath, { fileMustExist: false, timeout: 5000 });

            // Tuning ringan & stabilitas
            try { this.db.pragma('journal_mode = WAL'); } catch (e) { /* ignore */ }
            try { this.db.pragma('synchronous = NORMAL'); } catch (e) { /* ignore */ }
            try { this.db.pragma('busy_timeout = 5000'); } catch (e) { /* ignore */ }

            this.initializeTables();
            this.createDefaultAdmin();
            this.createDefaultBypassCode();
        } catch (e) {
            console.error('[AUTH-DB] Failed opening DB at', dbPath, '→', e && e.message);
            throw e; // biar PM2 tetap tahu ada error, tapi lognya jelas
        }
    }

    /**
     * Initialize database tables
     */
    initializeTables() {
        // Users table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                full_name TEXT,
                role TEXT DEFAULT 'viewer',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_login DATETIME,
                is_active INTEGER DEFAULT 1
            )
        `);

        // Bypass codes table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS bypass_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT UNIQUE NOT NULL,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                expires_at DATETIME,
                is_active INTEGER DEFAULT 1,
                usage_count INTEGER DEFAULT 0,
                max_usage INTEGER DEFAULT NULL
            )
        `);

        // Login history table (untuk audit)
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS login_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                username TEXT,
                login_type TEXT,
                ip_address TEXT,
                user_agent TEXT,
                success INTEGER,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        `);

        console.log('✅ Database tables initialized');
    }

    /**
     * Create default admin user
     */
    createDefaultAdmin() {
        try {
            const existingAdmin = this.db.prepare('SELECT * FROM users WHERE username = ?').get('swarnakasa');

            if (!existingAdmin) {
                const hashedPassword = bcrypt.hashSync('swarnakasa', 10);
                this.db.prepare(`
                    INSERT INTO users (username, password, full_name, role)
                    VALUES (?, ?, ?, ?)
                `).run('swarnakasa', hashedPassword, 'Swarnakasa ITERA', 'admin');

                console.log('✅ Default admin created - Username: swarnakasa, Password: swarnakasa');
                console.log('⚠️  PENTING: Ganti password default setelah login pertama!');
            }
        } catch (error) {
            console.error('Error creating default admin:', error);
        }
    }

    /**
     * Create default bypass code untuk dewan juri
     */
    createDefaultBypassCode() {
        try {
            const existingCode = this.db.prepare('SELECT * FROM bypass_codes WHERE code = ?').get('KRTI2025');

            if (!existingCode) {
                this.db.prepare(`
                    INSERT INTO bypass_codes (code, description, is_active)
                    VALUES (?, ?, ?)
                `).run('KRTI2025', 'Bypass code untuk Dewan Juri KRTI 2025', 1);

                console.log('✅ Default bypass code created: KRTI2025');
            }
        } catch (error) {
            console.error('Error creating default bypass code:', error);
        }
    }

    /**
     * Register new user
     */
    registerUser(username, password, fullName = null, role = 'viewer') {
        try {
            const hashedPassword = bcrypt.hashSync(password, 10);
            const result = this.db.prepare(`
                INSERT INTO users (username, password, full_name, role)
                VALUES (?, ?, ?, ?)
            `).run(username, hashedPassword, fullName, role);

            return {
                success: true,
                userId: result.lastInsertRowid,
                message: 'User registered successfully'
            };
        } catch (error) {
            if (error.message.includes('UNIQUE constraint failed')) {
                return { success: false, message: 'Username already exists' };
            }
            return { success: false, message: error.message };
        }
    }

    /**
     * Verify user login
     */
    verifyUser(username, password) {
        try {
            const user = this.db.prepare(`
                SELECT * FROM users WHERE username = ? AND is_active = 1
            `).get(username);

            if (!user) {
                return { success: false, message: 'Invalid username or password' };
            }

            const passwordMatch = bcrypt.compareSync(password, user.password);

            if (!passwordMatch) {
                return { success: false, message: 'Invalid username or password' };
            }

            // Update last login
            this.db.prepare(`
                UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?
            `).run(user.id);

            return {
                success: true,
                user: {
                    id: user.id,
                    username: user.username,
                    fullName: user.full_name,
                    role: user.role
                }
            };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Verify bypass code
     */
    verifyBypassCode(code) {
        try {
            const bypassCode = this.db.prepare(`
                SELECT * FROM bypass_codes
                WHERE code = ? AND is_active = 1
                AND (expires_at IS NULL OR expires_at > datetime('now'))
                AND (max_usage IS NULL OR usage_count < max_usage)
            `).get(code);

            if (!bypassCode) {
                return { success: false, message: 'Invalid or expired bypass code' };
            }

            // Increment usage count
            this.db.prepare(`
                UPDATE bypass_codes SET usage_count = usage_count + 1 WHERE id = ?
            `).run(bypassCode.id);

            return {
                success: true,
                bypassCode: {
                    id: bypassCode.id,
                    code: bypassCode.code,
                    description: bypassCode.description
                }
            };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Log login attempt
     */
    logLoginAttempt(username, loginType, ipAddress, userAgent, success, userId = null) {
        try {
            this.db.prepare(`
                INSERT INTO login_history (user_id, username, login_type, ip_address, user_agent, success)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(userId, username, loginType, ipAddress, userAgent, success ? 1 : 0);
        } catch (error) {
            console.error('Error logging login attempt:', error);
        }
    }

    /**
     * Create new bypass code
     */
    createBypassCode(code = null, description = '', expiresAt = null, maxUsage = null) {
        try {
            const newCode = code || `KRTI2025-${uuidv4().split('-')[0].toUpperCase()}`;

            this.db.prepare(`
                INSERT INTO bypass_codes (code, description, expires_at, max_usage)
                VALUES (?, ?, ?, ?)
            `).run(newCode, description, expiresAt, maxUsage);

            return { success: true, code: newCode };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Get all users
     */
    getAllUsers() {
        return this.db.prepare(`
            SELECT id, username, full_name, role, created_at, last_login, is_active
            FROM users
            ORDER BY created_at DESC
        `).all();
    }

    /**
     * Get all bypass codes
     */
    getAllBypassCodes() {
        return this.db.prepare(`
            SELECT * FROM bypass_codes ORDER BY created_at DESC
        `).all();
    }

    /**
     * Get login history
     */
    getLoginHistory(limit = 100) {
        return this.db.prepare(`
            SELECT * FROM login_history ORDER BY timestamp DESC LIMIT ?
        `).all(limit);
    }

    /**
     * Change user password
     */
    changePassword(userId, newPassword) {
        try {
            const hashedPassword = bcrypt.hashSync(newPassword, 10);
            this.db.prepare(`
                UPDATE users SET password = ? WHERE id = ?
            `).run(hashedPassword, userId);

            return { success: true, message: 'Password changed successfully' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Deactivate bypass code
     */
    deactivateBypassCode(codeId) {
        try {
            this.db.prepare(`
                UPDATE bypass_codes SET is_active = 0 WHERE id = ?
            `).run(codeId);

            return { success: true, message: 'Bypass code deactivated' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Close database connection
     */
    close() {
        this.db.close();
    }
}

module.exports = AuthDatabase;
