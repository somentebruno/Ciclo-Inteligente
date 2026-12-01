import { chromium } from '@playwright/test';

async function test() {
    let browser;
    try {
        browser = await chromium.launch({ headless: true });
        const page = await browser.newContext().then(c => c.newPage());
        await page.setViewportSize({ width: 1440, height: 900 });

        console.log('Acessando login...');
        await page.goto('https://ciclo-inteligente.vercel.app/login', { waitUntil: 'domcontentloaded' });

        console.log('Fazendo login...');
        await page.fill('input[type="email"]', 'bruno@test.com');
        await page.fill('input[type="password"]', 'password');
        await page.click('button:has-text("Log In")');

        console.log('Aguardando redirecionamento...');
        await page.waitForURL('**/home', { timeout: 15000 });
        await page.waitForTimeout(1000);

        console.log('✅ Login bem-sucedido!');
        console.log(`URL: ${page.url()}`);
        
        await page.screenshot({ path: 'test-login.png', fullPage: false });
        await browser.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro:', error.message.substring(0, 100));
        if (browser) await browser.close();
        process.exit(1);
    }
}

test();
