import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [{
    name: 'replay-social-preview',
    transformIndexHtml(html) {
      const site = process.env.REPLAY_SITE_URL
      if (!site) return html
      try {
        const image = new URL('preview.png', site.replace(/\/$/, '') + '/')
        return html.replace('content="./preview.png"', 'content="' + image.href + '"')
      } catch {
        return html
      }
    },
  }],
})
