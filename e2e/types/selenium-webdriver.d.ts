declare module 'selenium-webdriver' {
  export const Browser: { readonly CHROME: string }

  export const By: {
    id(value: string): Locator
    css(value: string): Locator
    xpath(value: string): Locator
    tagName(value: string): Locator
  }

  export const Key: {
    readonly CONTROL: string
    readonly BACK_SPACE: string
  }

  export class Builder {
    forBrowser(browser: string): Builder
    setChromeOptions(options: ChromeOptions): Builder
    build(): Promise<WebDriver>
  }

  export class Select {
    constructor(element: WebElement)
    selectByValue(value: string): Promise<void>
  }

  export const until: {
    elementLocated(locator: Locator): Condition<WebElement>
    elementIsVisible(element: WebElement): Condition<boolean>
    elementIsEnabled(element: WebElement): Condition<boolean>
    alertIsPresent(): Condition<Alert>
    urlContains(value: string): Condition<boolean>
  }

  export interface WebDriver {
    get(url: string): Promise<void>
    getCurrentUrl(): Promise<string>
    getTitle(): Promise<string>
    findElement(locator: Locator): WebElement
    findElements(locator: Locator): Promise<WebElement[]>
    wait<T>(
      condition: Condition<T> | (() => T | false | PromiseLike<T | false>),
      timeout?: number,
      message?: string,
    ): Promise<Exclude<T, false>>
    manage(): Manage
    switchTo(): SwitchTo
    executeScript<T = unknown>(script: string, ...args: unknown[]): Promise<T>
    executeAsyncScript<T = unknown>(
      script: ((...args: never[]) => unknown) | string,
      ...args: unknown[]
    ): Promise<T>
    takeScreenshot(): Promise<string>
    quit(): Promise<void>
  }

  export interface WebElement {
    click(): Promise<void>
    clear(): Promise<void>
    sendKeys(...values: string[]): Promise<void>
    getText(): Promise<string>
    getAttribute(name: string): Promise<string | null>
    isDisplayed(): Promise<boolean>
    isSelected(): Promise<boolean>
  }

  export interface Alert {
    accept(): Promise<void>
  }

  export interface ChromeOptions {
    addArguments(...arguments_: string[]): ChromeOptions
  }

  export interface Locator {
    using: string
    value: string
  }

  export interface Condition<T> {
    (driver: WebDriver): Promise<T>
  }

  export interface Manage {
    setTimeouts(timeouts: {
      implicit?: number
      pageLoad?: number
      script?: number
    }): Promise<void>
    window(): BrowserWindow
  }

  export interface BrowserWindow {
    setRect(rect: { width?: number; height?: number }): Promise<void>
  }

  export interface SwitchTo {
    alert(): Alert
  }
}

declare module 'selenium-webdriver/chrome.js' {
  export class Options {
    addArguments(...arguments_: string[]): Options
  }

  const chrome: { Options: typeof Options }
  export default chrome
}
