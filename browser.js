import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({
    headless : false,
    defaultViewport : null,
    args :  ["--start-maximized"]
});

const page = await browser.newPage();

console.log("Successfully launched the browser.");
console.log("Redirecting to VSB.");

await page.goto('https://registrar.yorku.ca/enrol/guide/vsb' ,{
    waitUntil : "domcontentloaded"
});

await page.waitForSelector("#code_number",{
    visible : true,
    timeout : 0
});

console.log("Success!");

await page.close();

