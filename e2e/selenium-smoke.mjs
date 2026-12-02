import { Browser, Builder } from "selenium-webdriver";

const appUrl = process.env.APP_URL ?? "http://localhost:5173";
const driver = await new Builder().forBrowser(Browser.CHROME).build();

try {
  await driver.get(appUrl);
  console.log("Page title:", await driver.getTitle());
  console.log("Current URL:", await driver.getCurrentUrl());
} finally {
  await driver.quit();
}
