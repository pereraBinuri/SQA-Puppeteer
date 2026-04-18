const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC07 - Resize Image (800x600)', function () {

  this.timeout(40000);

  const downloadPath = path.resolve('./downloads');
  // const page = global.page;

  before(async () => {
    const page = global.page;
    // Create downloads folder if not exists
    if (!fs.existsSync(downloadPath)) {
      fs.mkdirSync(downloadPath);
    }

    // Clear old files
    const files = fs.readdirSync(downloadPath);
    for (const file of files) {
      const filePath = path.join(downloadPath, file);
      fs.unlinkSync(filePath);
    }

    // Enable downloads
    const client = await page.target().createCDPSession();
    await client.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadPath,
    });
  });

  it('should resize image and download PNG file', async () => {
    const page = global.page;

    try {
      // Step 1: Open site
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to Resize → Resize Image
      await page.click('text/Resize');
      await page.waitForSelector('text/Resize Image');
      await page.click('text/Resize Image');

      console.log("Navigated to Resize Image");

      await new Promise(r => setTimeout(r, 3000));

      // Step 3: Upload image
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(
        path.resolve('./test-files/sample.jpg')
      );

      console.log("Image uploaded");

      // Step 4: Set width & height
      await page.waitForSelector('input[type="number"]');

      const inputs = await page.$$('input[type="number"]');

      if (inputs.length < 2) {
        throw new Error("Resize inputs not found");
      }

      await inputs[0].click({ clickCount: 3 });
      await inputs[0].type('800');

      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type('600');

      console.log("Dimensions set to 800x600");

      // Step 5: Uncheck "Keep aspect"
      const checkbox = await page.$('input[type="checkbox"]');
      if (checkbox) {
        const checked = await page.evaluate(el => el.checked, checkbox);
        if (checked) await checkbox.click();
      }

      console.log("Aspect ratio unchecked");

      await new Promise(r => setTimeout(r, 2000));

      // Step 6: Download resized image
      const before = fs.readdirSync(downloadPath);

      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const download = btns.find(b => b.innerText.includes('Download PNG'));
        if (download) download.click();
        else throw new Error("Download button not found");
      });

      console.log("Download clicked");

      await new Promise(r => setTimeout(r, 5000));

      const after = fs.readdirSync(downloadPath);
      const newFiles = after.filter(f => !before.includes(f));

      // Assertion
      assert.ok(newFiles.length > 0, "Download failed");
      
      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC07_Resize.png',
      });

      console.log("📸 Screenshot captured");

      console.log("Downloaded file:", newFiles[0]);
      console.log("✅ TC07 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC07_Resize_FAIL.png',
      });

      console.log("❌ TC07 FAIL:", err.message);
      throw err;
    }

  });

});