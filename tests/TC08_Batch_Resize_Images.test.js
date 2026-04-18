const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC08 - Batch Resize Images (640x480)', function () {

  this.timeout(50000);

  const downloadPath = path.resolve('./downloads');
  // const page = global.page;

  before(async () => {
    const page = global.page;
    // Create folder
    if (!fs.existsSync(downloadPath)) {
      fs.mkdirSync(downloadPath);
    }

    // Clear old files
    const oldFiles = fs.readdirSync(downloadPath);
    for (const file of oldFiles) {
      fs.unlinkSync(path.join(downloadPath, file));
    }

    // Enable downloads
    const client = await page.target().createCDPSession();
    await client.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadPath,
    });
  });

  it('should resize multiple images and download output', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate Resize → Bulk Resize
      await page.click('text/Resize');
      await page.waitForSelector('text/Bulk Resize');
      await page.click('text/Bulk Resize');

      console.log("Navigated to Batch Resize");
      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Upload images
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');

      await fileInput.uploadFile(
        path.resolve('./test-files/img1.jpg'),
        path.resolve('./test-files/img2.jpg'),
        path.resolve('./test-files/img3.jpg')
      );

      console.log("3 images uploaded");

      await page.waitForFunction(() => {
        return document.body.innerText.includes('img1.jpg');
      });

      // Step 4: Set dimensions
      const inputs = await page.$$('input[type="number"]');

      await inputs[0].click({ clickCount: 3 });
      await inputs[0].type('640');

      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type('480');

      console.log("Dimensions set");

      // Step 5: Capture BEFORE download
      const before = fs.readdirSync(downloadPath);

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.innerText.includes('Process'));
        if (btn) btn.click();
      });

      console.log("Processing started");

      await new Promise(r => setTimeout(r, 8000));

      // Step 6: Validate download
      const after = fs.readdirSync(downloadPath);
      const newFiles = after.filter(f => !before.includes(f));

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC08_BatchResize.png',
        fullPage: true
      });

      console.log("📸 Screenshot captured");

      // Assertion
      assert.ok(newFiles.length > 0, "Download failed");

      console.log("Downloaded files:", newFiles);
      console.log("✅ TC08 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC08_BatchResize_FAIL.png',
        fullPage: true
      });

      console.log("❌ TC08 FAIL:", err.message);
      throw err;
    }

  });

});