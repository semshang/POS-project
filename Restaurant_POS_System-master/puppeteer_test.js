const puppeteer = require('puppeteer');

(async () => {
    console.log("Starting Puppeteer...");
    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    
    page.on('response', async response => {
        if (response.status() === 500) {
            console.log(`RESPONSE [500] ${response.url()}`);
            try {
                const text = await response.text();
                console.log("500 BODY:", text);
            } catch(e) {}
        }
    });

    console.log("Navigating to frontend...");
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });

    console.log("Filling login form...");
    await page.type('input[type="email"]', 'admin@test.com');
    await page.type('input[type="password"]', 'password123');

    console.log("Clicking login...");
    await page.click('button[type="submit"]');

    await new Promise(r => setTimeout(r, 5000));
    
    await browser.close();
})();
