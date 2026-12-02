import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Browser, Builder, type WebDriver } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import { runAlbumCases } from './modules/albums.js'
import { runAuthCases } from './modules/auth.js'
import { runCalendarCases } from './modules/calendar.js'
import { runCoupleCases } from './modules/couple.js'
import { runDashboardCases } from './modules/dashboard.js'
import { runLoveCareCases } from './modules/love-care.js'
import { runMemoryCases } from './modules/memories.js'
import { runProfileCases } from './modules/profile.js'
import { runResponsiveCases } from './modules/responsive.js'
import { runUnlinkCases } from './modules/unlink.js'
import {
  assertIncludes,
  caseRunner,
  waitForBodyText,
  type SuiteContext,
  type TestAccount,
  type TestResult,
} from './support.js'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const baseUrl = (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const runId = new Date().toISOString().replace(/[:.]/g, '-')
const reportDir = path.join(projectRoot, 'e2e', 'reports', runId)
const password = 'CoupleSpace!Test92'
const emailSuffix = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`

const results: TestResult[] = []
const accountA: TestAccount = {
  displayName: `Selenium A ${emailSuffix}`,
  email: `selenium.a.${emailSuffix}@example.com`,
  password,
  birthDate: '1998-02-03',
}
const accountB: TestAccount = {
  displayName: `Selenium B ${emailSuffix}`,
  email: `selenium.b.${emailSuffix}@example.com`,
  password,
  birthDate: '1999-04-12',
}

const context: SuiteContext = {
  driver: undefined as unknown as WebDriver,
  partnerDriver: undefined as unknown as WebDriver,
  baseUrl,
  reportDir,
  runId,
  accountA,
  accountB,
  coupleName: `Couple Space E2E ${emailSuffix}`,
  inviteUrl: '',
  relationshipDate: '2020-01-15',
  privateMemoryTitle: `Private memory ${emailSuffix}`,
  sharedMemoryTitle: `Shared memory ${emailSuffix}`,
  privateEventTitle: `Private event ${emailSuffix}`,
  sharedEventTitle: `Shared event ${emailSuffix}`,
  privateAlbumName: `Private album ${emailSuffix}`,
  sharedAlbumName: `Shared album ${emailSuffix}`,
  photoCaption: `Photo caption ${emailSuffix}`,
  photoPath: path.join(reportDir, 'sample-photo.png'),
  invalidPhotoPath: path.join(reportDir, 'unsupported-file.txt'),
  results,
  runCase: (id, title, action, driver) =>
    caseRunner(context, id, title, action, driver),
}

const options = new chrome.Options()
options.addArguments(
  '--window-size=1440,1000',
  '--disable-notifications',
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--disable-extensions',
  '--no-sandbox',
)
if (process.env.HEADLESS === 'true') options.addArguments('--headless=new')

try {
  await mkdir(reportDir, { recursive: true })
  await createFixtures(context)
  context.driver = await new Builder()
    .forBrowser(Browser.CHROME)
    .setChromeOptions(options)
    .build()
  context.partnerDriver = await new Builder()
    .forBrowser(Browser.CHROME)
    .setChromeOptions(options)
    .build()
  await context.driver
    .manage()
    .setTimeouts({ implicit: 500, pageLoad: 30_000, script: 10_000 })
  await context.partnerDriver
    .manage()
    .setTimeouts({ implicit: 500, pageLoad: 30_000, script: 10_000 })

  await context.runCase('TC-ENV-001', 'Mở được website và API health', async () => {
    await context.driver.get(baseUrl)
    await waitForBodyText(context.driver, 'Couple Space')
    const health = (await context.driver.executeAsyncScript(function healthCheck(
      done: (result: { status: number; body: { status?: string } }) => void,
    ) {
      fetch('/api/v1/health').then(async (response) =>
        done({ status: response.status, body: await response.json() }),
      )
    })) as { status: number; body: { status?: string } }
    if (health.status !== 200 || health.body.status !== 'ok') {
      throw new Error(`Health check thất bại: HTTP ${health.status}.`)
    }
    assertIncludes(await context.driver.getTitle(), 'Couple Space', 'Tiêu đề trang')
  })
  const infraFailed = results.some(
    (result) => result.id === 'TC-ENV-001' && result.status === 'FAIL',
  )

  if (!infraFailed) {
    await runAuthCases(context)
    await runCoupleCases(context)
    await runDashboardCases(context)
    await runProfileCases(context)
    await runMemoryCases(context)
    await runCalendarCases(context)
    await runAlbumCases(context)
    await runResponsiveCases(context)
    await runLoveCareCases(context)
    await runUnlinkCases(context)
  }
} catch (error) {
  results.push({
    id: 'TC-ENV-002',
    title: 'Khởi tạo Chrome hoặc môi trường kiểm thử',
    status: 'FAIL',
    durationMs: 0,
    details: error instanceof Error ? error.message : String(error),
  })
  console.error(error)
} finally {
  await quit(context.driver)
  await quit(context.partnerDriver)
  await writeReports(context)
}

const passed = results.filter((result) => result.status === 'PASS').length
const failed = results.filter((result) => result.status === 'FAIL').length
console.log(
  `\nKết quả: ${passed} PASS, ${failed} FAIL. Báo cáo: e2e/reports/TEST_REPORT.md`,
)
if (failed > 0) process.exitCode = 1

async function createFixtures(suite: SuiteContext): Promise<void> {
  const onePixelPng =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nUEAAAAASUVORK5CYII='
  await writeFile(suite.photoPath, Buffer.from(onePixelPng, 'base64'))
  await writeFile(
    suite.invalidPhotoPath,
    'This is intentionally not an image file.',
    'utf8',
  )
}

async function quit(driver: WebDriver | undefined): Promise<void> {
  if (!driver) return
  try {
    await driver.quit()
  } catch {
    // Continue closing the other Chrome session and write the report.
  }
}

async function writeReports(suite: SuiteContext): Promise<void> {
  const passedCases = suite.results.filter((result) => result.status === 'PASS').length
  const failedCases = suite.results.filter((result) => result.status === 'FAIL').length
  const markdown = [
    '# Selenium E2E Report',
    '',
    `- Run: ${suite.runId}`,
    `- URL: ${suite.baseUrl}`,
    `- Chrome: ${process.env.HEADLESS === 'true' ? 'headless' : 'visible'}`,
    `- Result: ${passedCases} PASS / ${failedCases} FAIL / ${suite.results.length} total`,
    '- Scope: implemented M1/M2 flows and M3 CARE01–CARE03; each run creates new test users and leaves them in the local database.',
    '',
    '| Test Case | Kết quả | Thời gian | Chi tiết |',
    '| --- | --- | ---: | --- |',
    ...suite.results.map((result) => {
      const detail = [
        result.details?.replaceAll('|', '\\|') ?? '',
        result.screenshot
          ? `Screenshot: [${result.screenshot}](./${suite.runId}/${result.screenshot})`
          : '',
      ]
        .filter(Boolean)
        .join('<br>')
      return `| ${result.id} — ${result.title} | **${result.status}** | ${result.durationMs} ms | ${detail} |`
    }),
    '',
  ].join('\n')

  await mkdir(path.join(projectRoot, 'e2e', 'reports'), { recursive: true })
  await writeFile(
    path.join(projectRoot, 'e2e', 'reports', suite.runId, 'TEST_REPORT.md'),
    markdown.replaceAll(`./${suite.runId}/`, './'),
    'utf8',
  )
  await writeFile(
    path.join(projectRoot, 'e2e', 'reports', suite.runId, 'TEST_REPORT.json'),
    JSON.stringify(
      { runId: suite.runId, baseUrl: suite.baseUrl, results: suite.results },
      null,
      2,
    ),
    'utf8',
  )
  await writeFile(
    path.join(projectRoot, 'e2e', 'reports', 'TEST_REPORT.md'),
    markdown,
    'utf8',
  )
  await writeFile(
    path.join(projectRoot, 'e2e', 'reports', 'TEST_REPORT.json'),
    JSON.stringify(
      { runId: suite.runId, baseUrl: suite.baseUrl, results: suite.results },
      null,
      2,
    ),
    'utf8',
  )
}
