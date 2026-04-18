const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC05 - Large File Upload (>20MB)', function () {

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

  it('should NOT allow PDF download for files larger than 20MB', async () => {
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

      // Step 3: Upload large image
      await page.waitForSelector('input[type="file"]');
      const fileInput = await page.$('input[type="file"]');

      await fileInput.uploadFile(
        path.resolve('./test-files/large-image.jpg')
      );

      console.log("Large file uploaded");

      await new Promise(resolve => setTimeout(resolve, 4000));

      // Step 4: Click Create PDF
      await page.waitForSelector('text/Create PDF', { visible: true });

      const btn = await page.$('text/Create PDF');

      await page.evaluate(el => el.scrollIntoView(), btn);
      await new Promise(r => setTimeout(r, 1000));
      await page.evaluate(el => el.click(), btn);

      console.log("Create PDF clicked");

      // Step 5: Wait for download
      let downloadSuccess = false;
      let downloadedFile = null;

      for (let i = 0; i < 20; i++) {
        const files = fs.readdirSync(downloadPath);
        const pdf = files.find(file => file.endsWith('.pdf'));

        if (pdf) {
          downloadSuccess = true;
          downloadedFile = pdf;
          break;
        }

        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Assertion (NEGATIVE TEST)
      assert.ok(!downloadSuccess, "System allowed download for >20MB file");

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC05_Large_File.png',
      });

      console.log("📸 Screenshot captured");

      // // Assertion (NEGATIVE TEST)
      // assert.ok(!downloadSuccess, "System allowed download for >20MB file");

      console.log("✅ TC05 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC05_Large_File_FAIL.png',
      });

      console.log("❌ TC05 FAIL:", err.message);
      throw err;
    }

  });

});