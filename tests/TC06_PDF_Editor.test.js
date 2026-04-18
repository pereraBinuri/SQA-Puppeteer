const path = require('path');
const assert = require('assert');

describe('TC06 - PDF Editor Upload Validation', function () {

  this.timeout(30000);

  // const page = global.page;

  it('should upload PDF and validate file name in editor', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Open Editor dropdown
      await page.click('text/Editor');
      await page.waitForSelector('text/PDF Editor');
      await page.click('text/PDF Editor');

      console.log("Navigated to PDF Editor");

      // Step 3: Upload PDF
      await page.waitForSelector('input[type="file"]');

      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(
        path.resolve('./test-files/sample.pdf')
      );

      console.log("PDF uploaded");

      // Wait for upload
      await page.waitForFunction(() => {
        const input = document.querySelector('input[type="file"]');
        return input && input.files.length > 0;
      }, { timeout: 10000 });

      await new Promise(resolve => setTimeout(resolve, 7000));

      // Get uploaded file name
      const uploadedFileName = await page.evaluate(() => {
        const input = document.querySelector('input[type="file"]');
        return input && input.files.length > 0
          ? input.files[0].name
          : null;
      });

      // Assertion
      assert.strictEqual(
        uploadedFileName,
        'sample.pdf',
        "File name validation failed"
      );
      
      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC06_PDF_Editor.png',
        fullPage: true
      });

      console.log("📸 Screenshot captured");

      console.log("✅ TC06 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC06_PDF_Editor_FAIL.png',
        fullPage: true
      });

      console.log("❌ TC06 FAIL:", err.message);
      throw err;
    }

  });

});