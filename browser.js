import puppeteer from 'puppeteer';


/*This part opens the code up. For future reference:
- headless : false - the browser launches with a visible window
- defaultViewport : null & args : ["--start-maximized"] - Important to make sure that the chrome is opened maximized and webpage fills the window
*/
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

console.log("Loaded")

await page.waitForSelector("#code_number",{
    visible : true,
    timeout : 0
});


console.log("")
console.log("All available sessions: ")
const sessionOptions = await page.$$eval(".termRadioLabel", labels =>
    labels.map(label => label.innerTerxt.trim())
);

const userSession = prompt("Which session would you like? ")


console.log("Success!");

await page.close();

