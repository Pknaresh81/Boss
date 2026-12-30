const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const FALLBACK_CONFIG = {
    WEB: {
        type: 'WEB',
        port: 9222,
        exePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        userDataDir: 'C:\\ChromeData'
    },
    WEB2: {
        type: 'WEB2',
        port: 9223,
        exePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        userDataDir: 'C:\\EdgeData'
    },
    WEB3: {
        type: 'WEB3',
        port: 9224,
        exePath: 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
        userDataDir: 'C:\\BraveData'
    }
};

function resolveBrowserConfig(browserChoice, overrideConfig) {
    const value = String(browserChoice || 'WEB').trim().toUpperCase();
    const base =
        value === 'WEB2' || value === 'WEB 2' || value === 'EDGE'
            ? FALLBACK_CONFIG.WEB2
            : value === 'WEB3' || value === 'WEB 3' || value === 'BRAVE'
                ? FALLBACK_CONFIG.WEB3
                : FALLBACK_CONFIG.WEB;

    return {
        ...base,
        ...(overrideConfig || {}),
        type: String(overrideConfig?.type || base.type).toUpperCase()
    };
}

async function startManualLogin(browserChoice, credentials, options = {}) {
    try {
        const config = resolveBrowserConfig(browserChoice, options.browserConfig);
        const targetUrl = options.targetUrl || 'https://www.irctc.co.in/nget/train-search';

        console.log(`[LOGIN ${config.type}] Connecting... Port=${config.port} Profile=${config.userDataDir}`);
        console.log(`[LOGIN ${config.type}] Username received: ${credentials?.username ? 'YES' : 'NO'}`);
        console.log(`[LOGIN ${config.type}] Password received: ${credentials?.password ? 'YES' : 'NO'}`);

        let browser = null;
        let retries = 6;

        while (retries > 0) {
            try {
                browser = await puppeteer.connect({
                    browserURL: `http://127.0.0.1:${config.port}`,
                    defaultViewport: null
                });
                break;
            } catch (err) {
                retries--;

                if (retries === 5 && config.exePath && fs.existsSync(config.exePath)) {
                    fs.mkdirSync(config.userDataDir, { recursive: true });
                    const launchArgs = [
                        `--remote-debugging-port=${config.port}`,
                        `--user-data-dir=${config.userDataDir}`,
                        ...(options.proxyServer ? [`--proxy-server=${options.proxyServer}`] : []),
                        targetUrl
                    ];

                    const child = spawn(config.exePath, launchArgs, {
                        detached: true,
                        stdio: 'ignore'
                    });
                    child.unref();
                }

                if (retries === 0) {
                    throw new Error(`Failed to connect to ${config.type} on port ${config.port}.`);
                }

                await new Promise(resolve => setTimeout(resolve, 1500));
            }
        }

        const pages = await browser.pages();
        let page =
            pages.find(p => !p.isClosed() && (p.url() || '').includes('irctc.co.in')) ||
            pages.find(p => !p.isClosed());

        if (!page) {
            page = await browser.newPage();
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
        }

        const timeout = Number(options.timeout || 10 * 60 * 1000);
        await page.waitForFunction(() => {
            const bodyText = document.body ? document.body.innerText.toUpperCase() : '';
            return (
                bodyText.includes('LOGOUT') ||
                bodyText.includes('MY ACCOUNT') ||
                window.location.href.includes('user-profile')
            );
        }, { timeout, polling: 1000 });

        const cookies = await page.cookies('https://www.irctc.co.in').catch(() => []);
        const cookieMap = new Map();
        for (const c of cookies || []) {
            if (!c?.name) continue;
           // if (/^(_abck|bm_s|bm_sz|bm_so|bm_lso)$/i.test(c.name)) continue;
            cookieMap.set(c.name, c.value);
        }

        const cookieString = Array.from(cookieMap.entries())
            .map(([name, value]) => `${name}=${value}`)
            .join('; ');

        const sessionData = {
            browserType: config.type,
            cookies: cookieString,
            loginTime: new Date().toISOString()
        };

        const sessionDir = options.sessionDir || path.join(__dirname, 'Boss');
        fs.mkdirSync(sessionDir, { recursive: true });

        const sessionFilePath = path.join(
            sessionDir,
            `session_${config.type.toLowerCase()}.json`
        );
        fs.writeFileSync(sessionFilePath, JSON.stringify(sessionData, null, 2), 'utf8');

       if (options.disconnectAfterLogin && browser) {
            try { browser.disconnect(); } catch (_) {}
        }

        return {
            success: true,
            browser,
            page,
            session: sessionData
        };

    } catch (error) {
        console.error('[LOGIN ERROR]', error.message);
        return { success: false, error: error.message };
    }
}

module.exports = { startManualLogin };