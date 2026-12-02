import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { By, Key, Select, until, type WebDriver } from 'selenium-webdriver'

export type CaseStatus = 'PASS' | 'FAIL' | 'BLOCKED'

export interface TestResult {
  id: string
  title: string
  status: CaseStatus
  durationMs: number
  details?: string
  screenshot?: string
}

export interface TestAccount {
  displayName: string
  email: string
  password: string
  birthDate: string
}

export interface ApiResult {
  status: number
  body: unknown
  text: string
}

export interface SuiteContext {
  driver: WebDriver
  partnerDriver: WebDriver
  baseUrl: string
  reportDir: string
  runId: string
  accountA: TestAccount
  accountB: TestAccount
  coupleName: string
  inviteUrl: string
  relationshipDate: string
  privateMemoryTitle: string
  sharedMemoryTitle: string
  privateEventTitle: string
  sharedEventTitle: string
  privateAlbumName: string
  sharedAlbumName: string
  photoCaption: string
  photoPath: string
  invalidPhotoPath: string
  results: TestResult[]
  runCase(
    id: string,
    title: string,
    action: () => Promise<void>,
    driver?: WebDriver,
  ): Promise<void>
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

export function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: mong đợi ${JSON.stringify(expected)}, nhận ${JSON.stringify(actual)}`,
    )
  }
}

export function assertIncludes(actual: string, expected: string, label: string): void {
  if (!actual.includes(expected)) {
    throw new Error(
      `${label}: không tìm thấy ${JSON.stringify(expected)} trong ${JSON.stringify(actual)}`,
    )
  }
}

export async function go(driver: WebDriver, url: string): Promise<void> {
  await driver.get(url)
}

export async function byId(driver: WebDriver, id: string) {
  const element = await driver.wait(until.elementLocated(By.id(id)), 8_000)
  await driver.wait(until.elementIsVisible(element), 5_000)
  return element
}

export async function clickButton(driver: WebDriver, label: string): Promise<void> {
  const literal = xpathLiteral(label)
  const button = await driver.wait(
    until.elementLocated(By.xpath(`//button[normalize-space(.)=${literal}]`)),
    8_000,
  )
  await driver.wait(until.elementIsVisible(button), 5_000)
  await driver.wait(until.elementIsEnabled(button), 5_000)
  await button.click()
}

export async function fill(
  driver: WebDriver,
  id: string,
  value: string,
): Promise<void> {
  const element = await byId(driver, id)
  const type = await element.getAttribute('type')
  if (type === 'date') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    assert(match, `Ngày không đúng định dạng YYYY-MM-DD: ${value}`)
    await element.clear()
    await element.sendKeys(`${match[2]}${match[3]}${match[1]}`)
    assertEqual(await element.getAttribute('value'), value, `Giá trị ngày ${id}`)
    return
  }
  if (type === 'datetime-local') {
    const actual = (await driver.executeScript(
      "const input = document.getElementById(arguments[0]); const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set; setter?.call(input, arguments[1]); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); return input.value;",
      id,
      value,
    )) as string
    assertEqual(actual, value, `Giá trị ngày giờ ${id}`)
    return
  }
  await element.clear()
  await element.sendKeys(value)
}

export async function setSelect(
  driver: WebDriver,
  id: string,
  value: string,
): Promise<void> {
  const element = await byId(driver, id)
  await new Select(element).selectByValue(value)
}

export async function acceptConfirm(driver: WebDriver): Promise<void> {
  const alert = await driver.wait(until.alertIsPresent(), 5_000)
  await alert.accept()
}

export async function waitForBodyText(
  driver: WebDriver,
  expected: string,
  timeoutMs = 8_000,
): Promise<string> {
  await driver.wait(
    async () => {
      const body = await driver.findElement(By.tagName('body')).getText()
      return body.includes(expected)
    },
    timeoutMs,
    `Không thấy nội dung: ${expected}`,
  )
  return driver.findElement(By.tagName('body')).getText()
}

export async function bodyText(driver: WebDriver): Promise<string> {
  return driver.findElement(By.tagName('body')).getText()
}

export async function readAlert(driver: WebDriver): Promise<string> {
  const alert = await driver.wait(until.elementLocated(By.css('[role="alert"]')), 8_000)
  await driver.wait(until.elementIsVisible(alert), 5_000)
  return alert.getText()
}

export async function apiRequest(
  driver: WebDriver,
  route: string,
  method = 'GET',
  body?: unknown,
): Promise<ApiResult> {
  const result = (await driver.executeAsyncScript(
    function requestInBrowser(
      pathName: string,
      httpMethod: string,
      payload: unknown,
      done: (result: ApiResult | { error: string }) => void,
    ) {
      const headers: Record<string, string> = {}
      const options: RequestInit = {
        method: httpMethod,
        credentials: 'include',
        headers,
      }
      if (payload !== undefined && payload !== null) {
        headers['Content-Type'] = 'application/json'
        headers['Idempotency-Key'] = crypto.randomUUID()
        options.body = JSON.stringify(payload)
      }
      fetch(`/api/v1${pathName}`, options)
        .then(async (response) => {
          const text = await response.text()
          let parsed: unknown
          try {
            parsed = text ? JSON.parse(text) : null
          } catch {
            parsed = text
          }
          done({ status: response.status, body: parsed, text })
        })
        .catch((error: unknown) => done({ error: String(error) }))
    },
    route,
    method,
    body,
  )) as ApiResult | { error: string }

  if ('error' in result) throw new Error(`API ${method} ${route}: ${result.error}`)
  return result
}

export async function checkValidity(
  driver: WebDriver,
  id: string,
): Promise<{ valid: boolean; message: string }> {
  return (await driver.executeScript(
    `const input = document.getElementById(arguments[0]); return { valid: input.checkValidity(), message: input.validationMessage };`,
    id,
  )) as { valid: boolean; message: string }
}

export async function assertNoText(
  driver: WebDriver,
  text: string,
  label: string,
): Promise<void> {
  const current = await bodyText(driver)
  assert(!current.includes(text), `${label}: nội dung không được xuất hiện: ${text}`)
}

export async function caseRunner(
  context: Omit<SuiteContext, 'runCase' | 'results'> & {
    results: TestResult[]
  },
  id: string,
  title: string,
  action: () => Promise<void>,
  driver = context.driver,
): Promise<void> {
  const startedAt = Date.now()
  const result: TestResult = {
    id,
    title,
    status: 'PASS',
    durationMs: 0,
  }
  try {
    await action()
  } catch (error) {
    result.status = 'FAIL'
    result.details = error instanceof Error ? error.message : String(error)
    try {
      const screenshotsDir = path.join(context.reportDir, 'screenshots')
      await mkdir(screenshotsDir, { recursive: true })
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '_')
      const screenshotPath = path.join(screenshotsDir, `${safeId}.png`)
      await writeFile(screenshotPath, await driver.takeScreenshot(), 'base64')
      result.screenshot = path
        .relative(context.reportDir, screenshotPath)
        .split(path.sep)
        .join('/')
    } catch (screenshotError) {
      result.details += `; không chụp được screenshot: ${String(screenshotError)}`
    }
  } finally {
    result.durationMs = Date.now() - startedAt
    context.results.push(result)
    const suffix = result.details ? ` — ${result.details}` : ''
    console.log(`[${result.status}] ${id} ${title}${suffix}`)
  }
}

export async function assertNavigationContains(
  driver: WebDriver,
  expected: string,
): Promise<void> {
  await driver.wait(until.urlContains(expected), 8_000)
  const currentUrl = await driver.getCurrentUrl()
  assertIncludes(currentUrl, expected, 'URL')
}

export async function pressSelectAll(
  driver: WebDriver,
  id: string,
  value: string,
): Promise<void> {
  const element = await byId(driver, id)
  await element.click()
  await element.sendKeys(Key.CONTROL, 'a', Key.BACK_SPACE, value)
}

function xpathLiteral(value: string): string {
  if (!value.includes("'")) return `'${value}'`
  if (!value.includes('"')) return `"${value}"`
  return `concat(${value
    .split("'")
    .map((part) => `'${part}'`)
    .join(', "\'", ')})`
}
