const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC02 - PDF to Word Conversion', function () {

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

  it('should convert PDF to Word and download DOCX file', async () => {
    const page = global.page;

    try {
      // Step 1: Open homepage
      await page.goto('https://www.pixelssuite.com/', {
        waitUntil: 'networkidle2',
      });

      console.log("Homepage loaded");

      // Step 2: Navigate to PDF → Word
      await page.hover('text/Document Converter');
      await page.waitForSelector('text/PDF → Word');
      await page.click('text/PDF → Word');

      console.log("Navigated to PDF → Word");

      // Step 3: Upload PDF file
      await page.waitForSelector('input[type="file"]');
      const fileInput = await page.$('input[type="file"]');
      await fileInput.uploadFile(path.resolve('./test-files/sample.pdf'));

      console.log("PDF uploaded");

      // Step 4: Click Convert
      await page.waitForSelector('text/Convert to Word');
      await page.click('text/Convert to Word');

      console.log("Convert to Word clicked");

      // Step 5: Wait for auto-download
      await new Promise(resolve => setTimeout(resolve, 7000));

      // Step 6: Verify DOCX download
      const files = fs.readdirSync(downloadPath);
      const docxFile = files.find(file => file.endsWith('.docx'));

      // Screenshot (always capture)
      await page.screenshot({
        path: 'screenshots/TC02_PDF_to_Word.png',
      });

      console.log("📸 Screenshot captured");

      // Assertion
      assert.ok(docxFile, "DOCX file not downloaded");

      console.log("✅ TC02 PASS");

    } catch (err) {

      await page.screenshot({
        path: 'screenshots/TC02_PDF_to_Word_FAIL.png',
      });

      console.log("❌ TC02 FAIL", err.message);
      throw err; // required for Mochawesome
    }

  });

});