const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC12 - Crop WebP Functionality', function () {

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

  it('should crop WebP image and download successfully', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to Crop WebP
      await page.click('text/Crop');
      await page.waitForSelector('text/Crop WebP');
      await page.click('text/Crop WebP');

      console.log("Navigated to Crop WebP");

      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Upload image
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(
        path.resolve('./test-files/sample_crop.webp')
      );

      console.log("Image uploaded");

      // Step 4: Wait for canvas (IMPORTANT)
      await page.waitForSelector('canvas', { timeout: 10000 });

      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return false;

        const ctx = canvas.getContext('2d');
        if (!ctx) return false;

        const pixel = ctx.getImageData(0, 0, 1, 1).data;
        return pixel[3] !== 0;
      });

      console.log("Canvas ready");

      // Step 5: Enter crop values (based on your UI)
      const inputs = await page.$$('input[type="number"]');

      // X
      await inputs[0].click({ clickCount: 3 });
      await inputs[0].type('1000');

      // Y
      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type('300');

      // Width
      await inputs[2].click({ clickCount: 3 });
      await inputs[2].type('2000');

      // Height
      await inputs[3].click({ clickCount: 3 });
      await inputs[3].type('2000');

      console.log("Crop values entered");

      // Step 6: Wait for preview update
      await new Promise(r => setTimeout(r, 4000));

      // Optional: verify preview updated
      const previewCheck = await page.evaluate(() => {
        return document.body.innerText.includes('Width');
      });

      assert.ok(previewCheck, "Preview not updated");

      // Step 7: Capture BEFORE download
      const before = fs.readdirSync(downloadPath);

      // Step 8: Click Download
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.innerText.includes('Download'));
        if (btn) btn.click();
        else throw new Error("Download button not found");
      });

      console.log("Download clicked");

      // Step 9: Wait for download
      let downloadedFile = null;

      for (let i = 0; i < 15; i++) {
        const files = fs.readdirSync(downloadPath);
        const newFile = files.find(f => !before.includes(f));

        if (newFile) {
          downloadedFile = newFile;
          break;
        }

        await new Promise(r => setTimeout(r, 1000));
      }

      // Screenshot
      await page.screenshot({
        path: 'screenshots/TC12_Crop_WebP.png',
        fullPage: true
      });

      console.log("📸 Screenshot captured");

      // Assertions
      assert.ok(downloadedFile, "Download failed");

      const filePath = path.join(downloadPath, downloadedFile);
      const stats = fs.statSync(filePath);

      assert.ok(stats.size > 5000, "Downloaded file is invalid");

      console.log("Downloaded file:", downloadedFile);
      console.log("File size:", stats.size);

      console.log("✅ TC12 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC12_Crop_WebP_FAIL.png',
        fullPage: true
      });

      console.log("❌ TC12 FAIL:", err.message);
      throw err;
    }
  });
});