import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch: 'browser.spec.js', timeout: 30000,workers:1,
  use:{viewport:{width:1360,height:960},launchOptions:{executablePath:process.env.CHROMIUM_PATH||undefined}}
})
