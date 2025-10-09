/**
 * Authentication Middleware
 * Middleware untuk proteksi routes dan session management
 * KRTI 2025 - UAV Dashboard
 */

/**
 * Middleware untuk memastikan user sudah login
 */
function requireAuth(req, res, next) {
    if (req.session && (req.session.userId || req.session.bypassCode)) {
        return next();
    }
    
    // Jika request adalah API call, return JSON error
    if (req.path.startsWith('/api/')) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }
    
    // Jika request adalah HTML page, redirect ke login
    res.redirect('/login.html');
}

/**
 * Middleware untuk memastikan user adalah admin
 */
function requireAdmin(req, res, next) {
    if (req.session && req.session.userId && req.session.role === 'admin') {
        return next();
    }
    
    return res.status(403).json({
        success: false,
        message: 'Admin access required'
    });
}

/**
 * Middleware untuk check apakah user sudah login (tidak redirect)
 */
function checkAuth(req, res, next) {
    req.isAuthenticated = !!(req.session && (req.session.userId || req.session.bypassCode));
    req.user = req.session ? {
        id: req.session.userId,
        username: req.session.username,
        role: req.session.role,
        bypassCode: req.session.bypassCode
    } : null;
    next();
}

/**
 * Middleware untuk prevent authenticated users dari mengakses login page
 */
function redirectIfAuthenticated(req, res, next) {
    if (req.session && (req.session.userId || req.session.bypassCode)) {
        return res.redirect('/');
    }
    next();
}

module.exports = {
    requireAuth,
    requireAdmin,
    checkAuth,
    redirectIfAuthenticated
};
