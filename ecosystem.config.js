module.exports = {
  apps: [
    {
      name: 'auth-gateway',
      cwd: './apps/auth-gateway',
      script: 'npm',
      args: 'start',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        PORT: 3004,
        NODE_ENV: 'production'
      },
      error_file: './logs/auth-gateway-error.log',
      out_file: './logs/auth-gateway-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    },
    {
      name: 'super-admin',
      cwd: './apps/super-admin',
      script: 'npm',
      args: 'start',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        PORT: 3000,
        NODE_ENV: 'production'
      },
      error_file: './logs/super-admin-error.log',
      out_file: './logs/super-admin-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    },
    {
      name: 'diagnostic-center',
      cwd: './apps/diagnostic-center',
      script: 'npm',
      args: 'start',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        PORT: 3002,
        NODE_ENV: 'production'
      },
      error_file: './logs/diagnostic-center-error.log',
      out_file: './logs/diagnostic-center-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    },
    {
      name: 'tenant-portal',
      cwd: './apps/tenant',
      script: 'npm',
      args: 'start',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        PORT: 3001,
        NODE_ENV: 'production'
      },
      error_file: './logs/tenant-portal-error.log',
      out_file: './logs/tenant-portal-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    },
    {
      name: 'patient-portal',
      cwd: './apps/patient',
      script: 'npm',
      args: 'start',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        PORT: 3003,
        NODE_ENV: 'production'
      },
      error_file: './logs/patient-portal-error.log',
      out_file: './logs/patient-portal-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    }
  ]
};
