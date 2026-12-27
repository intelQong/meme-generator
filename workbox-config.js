module.exports = {
  globDirectory: 'dist',
  globPatterns: ['**/*.{html,js,css,png,svg,jpg,json,ttf,woff2,ico,webmanifest}'],
  swDest: 'dist/service-worker.js',
  clientsClaim: true,
  skipWaiting: true,
  cleanupOutdatedCaches: true,
  runtimeCaching: [
    {
      // The live popularity list: show the last copy at once, refresh it in the background.
      urlPattern: /^https:\/\/api\.imgflip\.com\/get_memes/,
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'online-list' }
    },
    {
      urlPattern: /^https:\/\/i\.imgflip\.com\//,
      handler: 'CacheFirst',
      options: { cacheName: 'online-templates', expiration: { maxEntries: 200, purgeOnQuotaError: true } }
    }
  ]
};
