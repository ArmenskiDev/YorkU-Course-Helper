import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless : false,
    defaultViewport : null,
    args :  ["--start-maximized"]
});

const page = await browser.newPage();
await page.goto('https://registrar.yorku.ca/enrol/guide/vsb');

