const path = require('path');
const fs = require('fs');
const assert = require('assert');

describe('TC15 - Meme Generator', function () {

    this.timeout(40000);

    const downloadPath = path.resolve('./downloads');

    before(async () => {
        const page = global.page;

        // Ensure download folder exists
        if (!fs.existsSync(downloadPath)) {
            fs.mkdirSync(downloadPath);
        }

        // Clear old files
        fs.readdirSync(downloadPath).forEach(file => {
            fs.unlinkSync(path.join(downloadPath, file));
        });

        // Enable download behavior
        const client = await page.target().createCDPSession();
        await client.send('Page.setDownloadBehavior', {
            behavior: 'allow',
            downloadPath: downloadPath,
        });
    });

    it('should generate meme and download PNG', async () => {

        const page = global.page;

        try {

            // STEP 1: Open site
            await page.goto('https://www.pixelssuite.com', { waitUntil: 'networkidle2' });
            console.log("Homepage loaded");

            // STEP 2: Open "More" dropdown
            await page.click('text/More');
            await page.waitForSelector('text/Meme Generator');
            await page.click('text/Meme Generator');

            console.log("Navigated to Meme Generator");

            // STEP 4: Upload image
            await page.waitForSelector('input[type="file"]');

            const fileInput = await page.$('input[type="file"]');
            await fileInput.uploadFile(path.resolve('./test-files/cat_for_meme.jpg'));

            console.log("Image uploaded");

            // STEP 5: Enter Top Text
            await page.waitForSelector('input');

            const inputs = await page.$$('input');

            await inputs[1].type("WHEN YOU TURN YOUR CAMERA ON BY MISTAKE");

            console.log("Top text entered");

            // STEP 6: Enter Bottom Text
            await inputs[2].type("AND EVERYONE IS ALREADY LOOKING");

            console.log("Bottom text entered");

            // STEP 7: Set Font Size (range input)
            const sliders = await page.$$('input[type="range"]');

            // Font size
            await page.evaluate(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const fontSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Font size')
                );

                if (!fontSlider) throw new Error("Font size slider not found");

                const nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeSetter.call(fontSlider, 62);

                fontSlider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Font size set to 62");

            await page.waitForFunction(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const fontSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Font size')
                );

                return fontSlider && fontSlider.value === "62";
            }, { timeout: 5000 });

            // Outline
            await page.evaluate(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const outlineSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Outline')
                );

                if (!outlineSlider) throw new Error("Outline slider not found");

                const nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeSetter.call(outlineSlider, 10);

                outlineSlider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Outline set to 10");

            await page.waitForFunction(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const outlineSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Outline')
                );

                return outlineSlider && outlineSlider.value === "10";
            }, { timeout: 5000 });

            // Padding
            await page.evaluate(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const paddingSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Padding')
                );

                if (!paddingSlider) throw new Error("Padding slider not found");

                const nativeSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype,
                    "value"
                ).set;

                nativeSetter.call(paddingSlider, 15);

                paddingSlider.dispatchEvent(new Event('input', { bubbles: true }));
            });

            console.log("Padding set to 15");

            await page.waitForFunction(() => {
                const sliders = Array.from(document.querySelectorAll('input[type="range"]'));

                const paddingSlider = sliders.find(slider =>
                    slider.closest('div').innerText.includes('Padding')
                );

                return paddingSlider && paddingSlider.value === "15";
            }, { timeout: 5000 });

            // STEP 8: Select JPG from dropdown
            await page.select('select', 'PNG');

            console.log("Format set to PNG");

            // STEP 9: Wait for Download Meme button
            await page.waitForFunction(() =>
                Array.from(document.querySelectorAll('button'))
                    .some(b => b.innerText.includes('Download Meme'))
            );

            // STEP 10: Click Download Meme
            await page.evaluate(() => {
                const btn = Array.from(document.querySelectorAll('button'))
                    .find(b => b.innerText.includes('Download Meme'));

                if (!btn) throw new Error("Download Meme button not found");

                btn.scrollIntoView();
                btn.click();
            });

            console.log("Download clicked");

            // STEP 11: Wait for download
            let downloadedFile = null;

            for (let i = 0; i < 15; i++) {
                const files = fs.readdirSync(downloadPath);
                const file = files.find(f => f.endsWith('.png'));

                if (file) {
                    downloadedFile = file;
                    break;
                }

                await new Promise(r => setTimeout(r, 1000));
            }

            // Screenshot
            await page.screenshot({
                path: 'screenshots/TC15_Meme.png',
                fullPage: true
            });

            console.log("📸 Screenshot captured");

            // Assertions
            assert.ok(downloadedFile, "PNG meme not downloaded");

            const filePath = path.join(downloadPath, downloadedFile);
            const stats = fs.statSync(filePath);

            assert.ok(stats.size > 5000, "Downloaded file is too small");

            console.log("Downloaded file:", downloadedFile);
            console.log("File size:", stats.size);

            console.log("✅ TC15 PASS");

        } catch (err) {

            await page.screenshot({
                path: 'screenshots/TC15_Meme_FAIL.png',
                fullPage: true
            });

            console.log("❌ TC15 FAIL:", err.message);
            throw err;
        }
    });
});