module.exports = {
  apps: [
    {
      name: 'sal-dev',
      script: './bin/sal',
      args: 'dev',
      watch: true,
      ignore_watch: ['node_modules', 'dist', '.git'],
      env: {
        NODE_ENV: 'development'
      }
    },
    {
      name: 'sal-build',
      script: './bin/sal',
      args: 'build',
      autorestart: false
    }
  ]
};
