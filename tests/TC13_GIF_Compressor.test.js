const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC13 - GIF Compressor Functionality', function () {

    this.timeout(50000);

    const downloadPath = path.resolve('./downloads');

    before(async () => {
        const page = global.page;

        // Setup download folder
        if (!fs.existsSync(downloadPath)) {
            fs.mkdirSync(downloadPath);
        }

        // Clear old downloads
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

    it('should compress GIF and download successfully', async () => {
        const page = global.page;

        try {
            // Step 1: Open homepage
            await page.goto('https://www.pixelssuite.com/', {
                waitUntil: 'networkidle2',
            });

            console.log("Homepage loaded");

            // Step 2: Navigate to GIF Compressor
            await page.click('text/Compress');
            await page.waitForSelector('text/GIF Compressor');
            await page.click('text/GIF Compressor');

            console.log("Navigated to GIF Compressor");

            await new Promise(r => setTimeout(r, 3000));

            // Step 3: Upload GIF
            await page.waitForSelector('input[type="file"]');

            const fileInput = await page.$('input[type="file"]');
            await fileInput.uploadFile(
                path.resolve('./test-files/sample_gif.gif')
            );

            console.log("GIF uploaded");

            // Step 4: Wait for preview
            await page.waitForSelector('img[alt="preview"]', { timeout: 15000 });

            // Ensure image is fully loaded
            await page.waitForFunction(() => {
                const img = document.querySelector('img[alt="preview"]');
                return img && img.complete && img.naturalWidth > 0;
            });

            console.log("Preview image loaded");

            // Step 5: Select Optimization (O2)
            const radios = await page.$$('input[type="radio"]');
            await radios[1].click(); // O2

            console.log("Optimization set to O2");

            // Step 6: Adjust Colors slider → 180
            await page.evaluate(() => {
                const sliders = document.querySelectorAll('input[type="range"]');

                const colorsSlider = sliders[0];

                const nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeSetter.call(colorsSlider, 180);
                colorsSlider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Colors set to 180");

            // Step 7: Adjust Lossy slider → 60
            await page.evaluate(() => {
                const sliders = document.querySelectorAll('input[type="range"]');

                const lossySlider = sliders[1];

                const nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeSetter.call(lossySlider, 60);
                lossySlider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Lossy set to 60");

            await new Promise(r => setTimeout(r, 2000));

            // Step 8: Click Compress

            await page.evaluate(() => {
                const btns = Array.from(document.querySelectorAll('div.space-y-3 button'));

                const target = btns.find(b => b.innerText.trim() === 'Compress');

                if (!target) throw new Error("Correct Compress button not found");

                target.click();
            });

            console.log("Correct Compress button clicked");

            // Step 9: Wait for compressed output
            await page.waitForFunction(() => {
                const images = Array.from(document.querySelectorAll('img'));

                return images.some(img =>
                    img.src.startsWith('blob:') &&
                    img.complete &&
                    img.naturalWidth > 0
                );
            }, { timeout: 20000 });

            console.log("Compression completed");

            // Step 10: Capture BEFORE download
            const before = fs.readdirSync(downloadPath);

            // Step 11: Click Download GIF

            // Wait for Download GIF button
            await page.waitForFunction(() => {
                return Array.from(document.querySelectorAll('button'))
                    .some(b => b.innerText.includes('Download GIF'));
            }, { timeout: 15000 });

            await page.evaluate(() => {
                const btn = Array.from(document.querySelectorAll('button'))
                    .find(b => b.innerText.includes('Download GIF'));

                if (!btn) throw new Error("Download button not found");

                btn.scrollIntoView();
                btn.click();
            });

            console.log("Download clicked");

            
            // Step 12: Wait for download
            let downloadedFile = null;

            for (let i = 0; i < 15; i++) {
                const files = fs.readdirSync(downloadPath);
                const newFile = files.find(f => !before.includes(f));

                if (newFile) {
                    downloadedFile = newFile;
                    break;
                }

                await new Promise(r => setTimeout(r, 1000));
            }

            // Screenshot
            await page.screenshot({
                path: 'screenshots/TC13_GIF_Compressor.png',
                fullPage: true
            });

            console.log("📸 Screenshot captured");

            // Assertions
            assert.ok(downloadedFile, "Download failed");

            const filePath = path.join(downloadPath, downloadedFile);
            const stats = fs.statSync(filePath);

            assert.ok(stats.size > 5000, "Downloaded file is invalid");

            console.log("Downloaded file:", downloadedFile);
            console.log("File size:", stats.size);

            console.log("✅ TC13 PASS");

        } catch (err) {

            await page.screenshot({
                path: 'screenshots/TC13_GIF_Compressor_FAIL.png',
                fullPage: true
            });

            console.log("❌ TC13 FAIL:", err.message);
            throw err;
        }
    });
});