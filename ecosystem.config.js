/**
 * PM2 Ecosystem Configuration
 * For production deployment of UAV Dashboard
 * KRTI 2025
 */

module.exports = {
  apps: [{
    name: 'uav-dashboard',
    script: './server_fixed.js',
    
    // Instances
    instances: 1,
    exec_mode: 'fork', // Use 'cluster' for multiple instances
    
    // Environment variables
    env: {
      NODE_ENV: 'development',
      PORT: 3003
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3003,
      MAX_PAYLOAD_SIZE: 10485760  // 10MB
    },
    
    // Logging
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    
    // Advanced features
    autorestart: true,
    watch: false, // Set to true for development
    max_memory_restart: '512M',
    
    // Restart delay
    restart_delay: 4000,
    
    // Process management
    kill_timeout: 5000,
    listen_timeout: 3000,
    
    // Monitoring
    min_uptime: '10s',
    max_restarts: 10,
    
    // Crash handling
    exp_backoff_restart_delay: 100,
    
    // Merge logs
    merge_logs: true,
    
    // Time before restart on crash
    wait_ready: true,
    
    // Instance name suffix
    instance_var: 'INSTANCE_ID',
    
    // Graceful shutdown
    shutdown_with_message: true,
    
    // Source map support
    source_map_support: true,
    
    // Node.js arguments
    node_args: '--max-old-space-size=512',
    
    // Interpreter
    interpreter: 'node',
    
    // Script arguments
    args: '',
    
    // Cron restart (optional - restart every day at 3 AM)
    // cron_restart: '0 3 * * *',
    
    // Auto restart on error
    autorestart: true,
    
    // Environment-specific settings
    env_file: '.env'
  }],
  
  // Deployment configuration
  deploy: {
    production: {
      user: 'deploy',
      host: 'your-server-ip',
      ref: 'origin/master',
      repo: 'https://github.com/Arrsahzyy/TD-OTW-PADANG.git',
      path: '/var/www/uav-dashboard',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': 'apt-get install git',
      env: {
        NODE_ENV: 'production'
      }
    }
  }
};
