import { chromium } from '@playwright/test';

async function test() {
    let browser;
    try {
        console.log('🚀 Testando aplicação...');
        browser = await chromium.launch({ headless: true });
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.setViewportSize({ width: 1440, height: 900 });

        console.log('📌 1. Acessando login...');
        await page.goto('https://ciclo-inteligente.vercel.app/login', { 
            waitUntil: 'domcontentloaded',
            timeout: 15000 
        });
        const loginStatus = page.url();
        console.log(`   Status: ${loginStatus.includes('login') ? '✅ OK' : '❌ Erro'}`);

        console.log('📌 2. Fazendo login...');
        await page.fill('input[type="email"]', 'bruno@test.com');
        await page.fill('input[type="password"]', 'password');
        await page.click('button[type="submit"]');
        
        await page.waitForURL('**/home', { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(1000);
        
        console.log(`   Status: ${page.url()}`);
        console.log(`   ✅ Logado: ${page.url().includes('home') ? 'SIM' : 'NÃO'}`);

        if (page.url().includes('home')) {
            console.log('📸 Capturando screenshot...');
            await page.screenshot({ path: 'test-prod.png', fullPage: false });
            console.log('✅ BANCO DE DADOS ESTÁ FUNCIONANDO! 🎉');
        }

        await browser.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro:', error.message);
        if (browser) await browser.close();
        process.exit(1);
    }
}

test();
