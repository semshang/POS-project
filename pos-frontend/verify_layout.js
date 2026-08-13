import { chromium } from 'playwright';
import fs from 'fs';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  
  // Create an initial page
  const page = await context.newPage();
  
  try {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    
    // Go to home page to see if we get redirected to auth or dashboard
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000); // Wait for potential redirects/rendering
    
    // Check if we are on the login page by looking for some text/inputs.
    // If there is a login, let's just log it so we know we need credentials.
    const url = page.url();
    console.log(`Current URL after loading: ${url}`);
    
    // We will attempt to login if we see login fields.
    // Assuming standard inputs for phone/email and password, or we might need to modify App.jsx.
    // Let's actually just visit the pages directly and see what happens.
    
    // 1. Rooms
    await page.goto('http://localhost:5173/rooms');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'rooms.png', fullPage: true });
    
    // Evaluate layout
    const roomsInfo = await page.evaluate(() => {
      const container = document.querySelector('.grid'); // The grid container
      if (!container) return 'No grid found';
      const styles = window.getComputedStyle(container);
      const cols = styles.getPropertyValue('grid-template-columns');
      return { gridTemplateColumns: cols, scrollWidth: document.body.scrollWidth, clientWidth: document.body.clientWidth };
    });
    console.log('Rooms layout info:', roomsInfo);

    // 2. Tables
    await page.goto('http://localhost:5173/tables');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'tables.png', fullPage: true });

    const tablesInfo = await page.evaluate(() => {
      const container = document.querySelector('.grid');
      if (!container) return 'No grid found';
      const styles = window.getComputedStyle(container);
      const cols = styles.getPropertyValue('grid-template-columns');
      return { gridTemplateColumns: cols, scrollWidth: document.body.scrollWidth, clientWidth: document.body.clientWidth };
    });
    console.log('Tables layout info:', tablesInfo);

    // 3. Reservations
    await page.goto('http://localhost:5173/reservations');
    await page.waitForTimeout(2000);
    
    // Click "Add Reservation" or similar button to open modal
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await btn.textContent();
      if (text && text.toLowerCase().includes('add reservation')) {
        await btn.click();
        await page.waitForTimeout(1000);
        break;
      }
    }
    
    await page.screenshot({ path: 'reservations.png', fullPage: true });

    const reservationsInfo = await page.evaluate(() => {
      const container = document.querySelector('.grid');
      let gridCols = null;
      if (container) {
        gridCols = window.getComputedStyle(container).getPropertyValue('grid-template-columns');
      }
      return { gridTemplateColumns: gridCols, scrollWidth: document.body.scrollWidth, clientWidth: document.body.clientWidth };
    });
    console.log('Reservations layout info:', reservationsInfo);

  } catch (err) {
    console.error('Error during automation:', err);
  } finally {
    await browser.close();
  }
})();
