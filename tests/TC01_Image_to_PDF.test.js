const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC01 - Image to PDF Conversion', function () {

  this.timeout(30000);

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

  it('should convert image to PDF and download file', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate via dropdown
      await page.hover('text/Document Converter');
      await page.waitForSelector('text/Image → PDF');
      await page.click('text/Image → PDF');

      console.log("Navigated to Image → PDF");

      // Step 3: Upload image
      await page.waitForSelector('input[type="file"]');
      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(path.resolve('./test-files/sample.jpg'));

      console.log("Image uploaded");

      // Step 4: Click Create PDF
      await page.waitForSelector('text/Create PDF');
      await page.click('text/Create PDF');

      console.log("Create PDF clicked");

      // Step 5: Wait for auto-download
      await new Promise(resolve => setTimeout(resolve, 7000));

      // Step 6: Verify download
      const files = fs.readdirSync(downloadPath);

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC01_ImageToPDF.png',
      });

      console.log("📸 Screenshot captured");

      // Assertion (IMPORTANT)
      assert.ok(files.length > 0, "File not downloaded");

      console.log("✅ TC01 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC01_ImageToPDF_FAIL.png',
      });

      console.log("❌ TC01 FAIL", err.message);
      throw err; // important for Mochawesome
    }

  });

});