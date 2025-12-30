module.exports = {
  apps: [
    {
      name: 'nse-master-prod',
      script: './dist/master.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: './logs/master-error.log',
      out_file: './logs/master-out.log',
      merge_logs: true,
      env: {
        NODE_ENV: 'production',
        LOG_LEVEL: 'info'
      },
    },
    {
      name: 'nse-archiver-prod',
      script: './dist/archiver.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: './logs/archiver-error.log',
      out_file: './logs/archiver-out.log',
      merge_logs: true,
      env: {
        NODE_ENV: 'production',
        LOG_LEVEL: 'info'
      },
    },
  ],
};
