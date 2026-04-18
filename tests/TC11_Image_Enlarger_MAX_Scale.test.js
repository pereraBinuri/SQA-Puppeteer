const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC11 - Image Enlarger (Max Scale 800%)', function () {

  this.timeout(40000);

  const downloadPath = path.resolve('./downloads');

  before(async () => {
    const page = global.page;

    // Setup download folder
    if (!fs.existsSync(downloadPath)) {
      fs.mkdirSync(downloadPath);
    }

    // Clear old files
    fs.readdirSync(downloadPath).forEach(file => {
      fs.unlinkSync(path.join(downloadPath, file));
    });

    // Enable downloads
    const client = await page.target().createCDPSession();
    await client.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadPath,
    });
  });

  it('should enlarge image to maximum 800% and download PNG', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to Image Enlarger
      await page.click('text/Resize');
      await page.waitForSelector('text/Image Enlarger');
      await page.click('text/Image Enlarger');

      console.log("Navigated to Image Enlarger");

      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Upload image
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(
        path.resolve('./test-files/sample.jpg')
      );

      console.log("Image uploaded");

      // Wait for UI
      await page.waitForSelector('input[type="range"]');

      // Step 4: Set slider to MAX (800%) using native setter
      await page.evaluate(() => {
        const slider = document.querySelector('input[type="range"]');

        const nativeSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        ).set;

        nativeSetter.call(slider, 800);

        slider.dispatchEvent(new Event('input', { bubbles: true }));
      });

      console.log("Slider set to 800%");

      // Wait until UI reflects 800%
      await page.waitForFunction(() => {
        return document.body.innerText.includes('800%');
      }, { timeout: 10000 });

      // Wait for canvas to be ready
      await page.waitForSelector('canvas', { timeout: 10000 });

      // Wait until canvas has actual rendered pixels
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return false;

        const ctx = canvas.getContext('2d');
        if (!ctx) return false;

        const pixel = ctx.getImageData(0, 0, 1, 1).data;

        return pixel[3] !== 0;
      }, { timeout: 15000 });

      console.log("Canvas rendering completed");

      // Extra wait for heavy processing
      await new Promise(r => setTimeout(r, 5000));

      // Step 5: Validate scale = 800%
      const scaleText = await page.evaluate(() => {
        const el = Array.from(document.querySelectorAll('span'))
          .find(s => s.innerText.includes('%'));
        return el ? el.innerText : null;
      });

      console.log("Detected scale:", scaleText);

      assert.ok(scaleText === '800%', "Scale is not set to 800%");

      // Step 6: Validate dimension increased
      const dimensionCheck = await page.evaluate(() => {
        return document.body.innerText.includes('New:');
      });

      assert.ok(dimensionCheck, "Dimension not updated");

      // Step 7: Capture BEFORE download
      const before = fs.readdirSync(downloadPath);

      // Click Download
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.innerText.includes('Download PNG'));
        if (btn) btn.click();
        else throw new Error("Download button not found");
      });

      console.log("Download clicked");

      await new Promise(r => setTimeout(r, 6000));

      // Step 8: Validate download

      const after = fs.readdirSync(downloadPath);
      const newFiles = after.filter(f => !before.includes(f));

      assert.ok(newFiles.length > 0, "Download failed at 800%");

      const filePath = path.join(downloadPath, newFiles[0]);
      const stats = fs.statSync(filePath);

      assert.ok(stats.size > 5000, "Downloaded image is invalid (blank)");

      console.log("Downloaded file:", newFiles[0]);
      console.log("File size:", stats.size);

      // Screenshot
      await page.screenshot({
        path: 'screenshots/TC11_Max_800.png',
        fullPage: true
      });

      console.log("📸 Screenshot captured");
      console.log("✅ TC11 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC11_Max_800_FAIL.png',
        fullPage: true
      });

      console.log("❌ TC11 FAIL:", err.message);
      throw err;
    }

  });

});