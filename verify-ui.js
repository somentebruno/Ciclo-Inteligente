import { chromium } from '@playwright/test';

async function captureScreenshot() {
    let browser;
    try {
        console.log('🚀 Iniciando navegador Playwright...');
        browser = await chromium.launch({ headless: true });
        const context = await browser.newContext();
        const page = await context.newPage();

        // Set viewport to 1440x900
        await page.setViewportSize({ width: 1440, height: 900 });

        console.log('🌐 Acessando http://localhost:8080/home...');
        const response = await page.goto('http://localhost:8080/home', {
            waitUntil: 'domcontentloaded',
            timeout: 10000
        });
        console.log(`📊 Status HTTP: ${response?.status()}`);

        // Check if redirected to login
        if (page.url().includes('/login')) {
            console.log('🔐 Redirecionado para login, fazendo autenticação...');

            // Esperar campos ficarem visíveis
            await page.waitForSelector('input[type="email"]', { timeout: 5000 });

            // Preencher campos
            await page.fill('input[type="email"]', 'bruno@test.com');
            await page.fill('input[type="password"]', 'password');

            // Encontrar e clicar no botão (tenta vários seletores)
            const buttonSelectors = [
                'button[type="submit"]',
                'button:has-text("Log In")',
                'button:has-text("LOG IN")',
                'form button'
            ];

            let clicked = false;
            for (const selector of buttonSelectors) {
                try {
                    const button = await page.$(selector);
                    if (button) {
                        await page.click(selector);
                        clicked = true;
                        console.log(`✓ Clicou no botão usando seletor: ${selector}`);
                        break;
                    }
                } catch (e) {
                    // continua tentando
                }
            }

            if (!clicked) {
                console.log('⚠️  Não conseguiu clicar no botão, fazendo press Enter...');
                await page.press('input[type="password"]', 'Enter');
            }

            console.log('⏳ Aguardando redirect para home...');
            await page.waitForURL('**/home', { timeout: 10000 }).catch(() => {});
        }

        // Wait for JS rendering
        console.log('⏳ Aguardando renderização...');
        await page.waitForTimeout(2000);

        console.log('📸 Capturando screenshot (modo claro)...');
        await page.screenshot({
            path: 'screenshot-home.png',
            fullPage: false
        });

        console.log('✅ Screenshot salva: screenshot-home.png');
        console.log(`🎯 URL: ${page.url()}`);

        // Test dark mode toggle
        console.log('🌙 Testando modo escuro...');
        const themeToggleButton = await page.locator('button[aria-label*="Tema"]');
        await themeToggleButton.click();

        // Wait for state update and re-render
        await page.waitForTimeout(500);
        await page.evaluate(() => {
            // Force browser reflow
            void document.documentElement.offsetHeight;
        });
        await page.waitForTimeout(1500);

        // Verify dark class is applied
        const htmlClass = await page.locator('html').getAttribute('class');
        const bgColor = await page.locator('div').first().evaluate((el) => window.getComputedStyle(el).backgroundColor);
        console.log(`📋 Classes no HTML: ${htmlClass || 'nenhuma'}`);
        console.log(`🎨 Cor de fundo: ${bgColor}`);

        console.log('📸 Capturando screenshot (modo escuro)...');
        await page.screenshot({
            path: 'screenshot-home-dark.png',
            fullPage: false
        });

        console.log('✅ Screenshot salva: screenshot-home-dark.png');

        await browser.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro:', error.message);
        if (browser) await browser.close();
        process.exit(1);
    }
}

console.log('▶️  Iniciando verificação visual com Playwright...\n');
captureScreenshot();
