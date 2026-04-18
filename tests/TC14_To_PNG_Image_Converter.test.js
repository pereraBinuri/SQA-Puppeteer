const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC14 - To PNG Image Converter', function () {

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
            await page.goto('https://www.pixelssuite.com', { waitUntil: 'networkidle2' });
            console.log("Homepage loaded");

            // Step 2: Click Image Converter dropdown
            await page.click('text/Image Converter');
            await page.waitForSelector('text/To PNG');
            await page.click('text/To PNG');

            console.log("Navigated to To PNG");

            // Step 3: Upload image
            await page.waitForSelector('input[type="file"]');
            const fileInput = await page.$('input[type="file"]');
            await fileInput.uploadFile(path.resolve('./test-files/sample.jpg'));

            console.log("Image uploaded");

            // Step 5: Click Download
            await page.waitForSelector('text/Download');
            await page.click('text/Download');

            console.log("Download clicked");

            // Step 9: Wait for download
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Step 6: Verify PNG download
            const files = fs.readdirSync(downloadPath);
            const PNGFile = files.find(file => file.endsWith('.png'));

            // Screenshot
            await page.screenshot({
                path: 'screenshots/TC14_ToPNG.png',
                fullPage: true
            });

            console.log("📸 Screenshot captured");
            // Assertion
            assert.ok(PNGFile, "PNG file not downloaded");
            // assert.ok(stats.size > 5000, "Downloaded file is invalid");

            console.log("Downloaded file:", PNGFile);
            // console.log("File size:", stats.size);

            console.log("✅ TC14 PASS");

        } catch (err) {

            await page.screenshot({
                path: 'screenshots/TC14_ToPNG_FAIL.png',
                fullPage: true
            });

            console.log("❌ TC14 FAIL:", err.message);
            throw err;
        }
    });
});