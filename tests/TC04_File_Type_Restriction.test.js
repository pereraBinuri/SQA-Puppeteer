const assert = require('assert');

describe('TC04 - File Type Restriction (Image Upload)', function () {

  this.timeout(20000);

  // const page = global.page;

  it('should restrict file input to image types only', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to Image → PDF
      await page.hover('text/Document Converter');
      await page.waitForSelector('text/Image → PDF');
      await page.click('text/Image → PDF');

      console.log("Navigated to Image → PDF");

      // Step 3: Check file input accept attribute
      await page.waitForSelector('input[type="file"]');

      const acceptType = await page.$eval(
        'input[type="file"]',
        el => el.getAttribute('accept')
      );

      console.log("Accept attribute:", acceptType);

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC04_FileTypeRestriction.png',
      });

      console.log("📸 Screenshot captured");

      // Step 4: Validate restriction (Assertion)
      const isRestricted = acceptType && acceptType.includes('image');

      assert.ok(isRestricted, "File input does not restrict to image types");

      console.log("✅ TC04 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC04_FileTypeRestriction_FAIL.png',
      });

      console.log("❌ TC04 FAIL", err.message);
      throw err;
    }

  });

});