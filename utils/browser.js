const puppeteer = require('puppeteer');

async function launchBrowser() {
  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();
  await page.goto('https://www.pixelssuite.com/');
  return { browser, page };
}

module.exports = { launchBrowser };