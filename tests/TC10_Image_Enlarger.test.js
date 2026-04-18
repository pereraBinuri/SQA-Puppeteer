const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC10 - Image Enlarger', function () {

    this.timeout(40000);

    const downloadPath = path.resolve('./downloads');

    before(async () => {
        const page = global.page;

        // Create download folder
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

    it('should enlarge image using slider and download PNG', async () => {
        const page = global.page;

        try {
            // Step 1: Open homepage
            await page.goto('https://www.pixelssuite.com/', {
                waitUntil: 'networkidle2',
            });

            console.log("Homepage loaded");

            // Step 2: Navigate Resize → Image Enlarger
            await page.click('text/Resize');
            await page.waitForSelector('text/Image Enlarger');
            await page.click('text/Image Enlarger');

            console.log("Navigated to Image Enlarger");

            await new Promise(r => setTimeout(r, 3000));

            // Step 3: Upload image
            await page.waitForSelector('input[type="file"]');

            const fileInput = await page.$('input[type="file"]');

            await fileInput.uploadFile(
                path.resolve('./test-files/sample.jpg')
            );

            console.log("Image uploaded");

            //Wait for slider (correct sync point)
            await page.waitForSelector('input[type="range"]');

            console.log("UI ready after upload");

            // Step 4: Move slider (REAL USER INTERACTION)
            await page.evaluate(() => {
                const slider = document.querySelector('input[type="range"]');

                const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeInputValueSetter.call(slider, 400);

                slider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Slider moved");

            await new Promise(r => setTimeout(r, 2000));

            // Step 5: Validate scale changed
            const scaleText = await page.evaluate(() => {
                const el = Array.from(document.querySelectorAll('span'))
                    .find(s => s.innerText.includes('%'));
                return el ? el.innerText : null;
            });

            console.log("Detected scale:", scaleText);

            assert.ok(scaleText !== '200%', "Scale did not change");

            // Step 6: Capture BEFORE download
            const before = fs.readdirSync(downloadPath);

            // Click Download
            await page.evaluate(() => {
                const btns = Array.from(document.querySelectorAll('button'));
                const btn = btns.find(b => b.innerText.includes('Download PNG'));
                if (btn) btn.click();
                else throw new Error("Download button not found");
            });

            console.log("Download clicked");

            await new Promise(r => setTimeout(r, 5000));

            // Step 7: Validate download
            const after = fs.readdirSync(downloadPath);
            const newFiles = after.filter(f => !before.includes(f));

            // Screenshot (only once)
            await page.screenshot({
                path: 'screenshots/TC10_Image_Enlarger.png',
                fullPage: true
            });

            console.log("📸 Screenshot captured");

            assert.ok(newFiles.length > 0, "Download failed");

            console.log("Downloaded file:", newFiles[0]);
            console.log("✅ TC10 PASS");

        } catch (err) {

            await page.screenshot({
                path: 'screenshots/TC10_Image_Enlarger_FAIL.png',
                fullPage: true
            });

            console.log("❌ TC10 FAIL:", err.message);
            throw err;
        }

    });

});