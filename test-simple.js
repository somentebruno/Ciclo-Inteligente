import { chromium } from '@playwright/test';

async function test() {
    let browser;
    try {
        browser = await chromium.launch({ headless: true });
        const page = await browser.newContext().then(c => c.newPage());
        await page.setViewportSize({ width: 1440, height: 900 });

        console.log('Acessando /home...');
        const response = await page.goto('https://ciclo-inteligente.vercel.app/home', { 
            waitUntil: 'networkidle',
            timeout: 15000 
        });
        
        console.log(`Status HTTP: ${response?.status()}`);
        console.log(`URL: ${page.url()}`);
        
        await page.waitForTimeout(1000);
        await page.screenshot({ path: 'test-prod.png', fullPage: false });
        console.log('Screenshot salva!');

        await browser.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro:', error.message);
        process.exit(1);
    }
}

test();
