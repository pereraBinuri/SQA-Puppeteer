const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC03 - Word to PDF Conversion', function () {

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

  it('should convert Word to PDF and download file', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Open dropdown
      await page.hover('text/Document Converter');

      await page.waitForSelector('text/Word → PDF');
      await page.click('text/Word → PDF');

      console.log("Navigated to Word → PDF");

      // Step 3: Upload DOCX file
      await page.waitForSelector('input[type="file"]');
      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(path.resolve('./test-files/sample.docx'));

      console.log("DOCX uploaded");

      await new Promise(resolve => setTimeout(resolve, 2000));

      // Step 4: Click Convert
      await page.waitForSelector('text/Convert to PDF', { visible: true });

      const convertBtn = await page.$('text/Convert to PDF');

      await page.evaluate(el => el.scrollIntoView(), convertBtn);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await page.evaluate(el => el.click(), convertBtn);

      console.log("Convert to PDF clicked");

      // Step 5: Wait for download (dynamic polling)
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

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC03_Word_to_PDF.png',
      });

      console.log("📸 Screenshot captured");

      // Assertion
      assert.ok(downloadSuccess, "PDF file not downloaded");

      console.log("✅ TC03 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC03_Word_to_PDF_FAIL.png',
      });

      console.log("❌ TC03 FAIL", err.message);
      throw err;
    }

  });

});