const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC09 - Invalid Dimensions in Batch Resize', function () {

  this.timeout(40000);

  const downloadPath = path.resolve('./downloads');
  // const page = global.page;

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

  it('should NOT allow resize when dimensions are ≤ 0', async () => {
    const page = global.page;

    try {
      // Step 1: Open site
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to Bulk Resize
      await page.click('text/Resize');
      await page.waitForSelector('text/Bulk Resize');
      await page.click('text/Bulk Resize');

      console.log("Navigated to Bulk Resize");

      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Upload images
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');

      await fileInput.uploadFile(
        path.resolve('./test-files/img1.jpg'),
        path.resolve('./test-files/img2.jpg')
      );

      console.log("Images uploaded");

      await page.waitForFunction(() =>
        document.body.innerText.includes('img1.jpg')
      );

      // Step 4: Enter INVALID values
      const inputs = await page.$$('input[type="number"]');

      await inputs[0].click({ clickCount: 3 });
      await inputs[0].type('0');

      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type('-100');

      console.log("Invalid dimensions entered");

      // Step 5: Capture BEFORE
      const before = fs.readdirSync(downloadPath);

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => b.innerText.includes('Process'));
        if (btn) btn.click();
      });

      console.log("Process button clicked");

      await new Promise(r => setTimeout(r, 5000));

      // Step 6: Check downloads
      const after = fs.readdirSync(downloadPath);
      const newFiles = after.filter(f => !before.includes(f));

      console.log("📸 Screenshot captured");

      // Assertion (NEGATIVE TEST)
      assert.ok(newFiles.length === 0, "System allowed invalid dimensions");

      // Screenshot ONLY if PASS
      await page.screenshot({
        path: 'screenshots/TC09_Invalid_Dimensions.png',
        fullPage: true
      });

      console.log("📸 Screenshot captured");
      console.log("✅ PASS: Invalid dimensions correctly rejected");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC09_Invalid_Dimensions_FAIL.png',
        fullPage: true
      });

      console.log("❌ TC09 FAIL:", err.message);
      throw err;
    }

  });

});