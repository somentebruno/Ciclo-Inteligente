import { chromium } from '@playwright/test';

async function testLive() {
    let browser;
    try {
        console.log('🚀 Iniciando navegador...');
        browser = await chromium.launch({ headless: true });
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.setViewportSize({ width: 1440, height: 900 });

        console.log('🌐 Acessando https://ciclo-inteligente.vercel.app/home...');
        const response = await page.goto('https://ciclo-inteligente.vercel.app/home', {
            waitUntil: 'networkidle',
            timeout: 30000
        });
        console.log(`📊 Status HTTP: ${response?.status()}`);

        if (page.url().includes('/login')) {
            console.log('🔐 Login necessário...');
            await page.waitForSelector('input[type="email"]', { timeout: 10000 });
            await page.fill('input[type="email"]', 'bruno@test.com');
            await page.fill('input[type="password"]', 'password');

            const btn = await page.locator('button[type="submit"], button:has-text("Log In")').first();
            await btn.click();

            await page.waitForURL('**/home', { timeout: 10000 }).catch(() => {});
        }

        await page.waitForTimeout(2000);

        console.log('📸 Capturando screenshot...');
        await page.screenshot({
            path: 'screenshot-live.png',
            fullPage: false
        });

        console.log('✅ Screenshot salva: screenshot-live.png');
        console.log(`🎯 URL: ${page.url()}`);

        await browser.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro:', error.message);
        if (browser) await browser.close();
        process.exit(1);
    }
}

testLive();
