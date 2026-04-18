const puppeteer = require('puppeteer');

exports.mochaHooks = {

  async beforeAll() {
    this.timeout(60000);

    const browser = await puppeteer.launch({ headless: false });
    const page = await browser.newPage();

    global.browser = browser;
    global.page = page;

    console.log("🚀 Global browser launched");
  },

  async afterAll() {
    this.timeout(60000); // ✅ FIX: increase timeout for closing browser
    await global.browser.close();
    // console.log("Ignoring browser close error");
  }

};