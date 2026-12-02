import { By } from 'selenium-webdriver'
import {
  assert,
  assertIncludes,
  assertNavigationContains,
  clickButton,
  fill,
  go,
  readAlert,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

export async function runAuthCases(context: SuiteContext): Promise<void> {
  const { driver, accountA } = context

  await context.runCase('TC-AUTH-001', 'Đăng ký tài khoản hợp lệ', async () => {
    await go(driver, `${context.baseUrl}/register`)
    await fill(driver, 'displayName', accountA.displayName)
    await fill(driver, 'birthDate', accountA.birthDate)
    await fill(driver, 'email', accountA.email)
    await fill(driver, 'password', accountA.password)
    await clickButton(driver, 'Tạo tài khoản')
    await assertNavigationContains(driver, '/dashboard')
    const text = await waitForBodyText(driver, 'Tạo không gian của hai bạn')
    assert(
      text.includes('Tạo không gian của hai bạn'),
      'Tài khoản mới phải vào trạng thái chưa có không gian.',
    )
  })

  await context.runCase(
    'TC-AUTH-002',
    'Từ chối đăng nhập với mật khẩu sai',
    async () => {
      await driver.findElement(By.css('button[aria-label="Đăng xuất"]')).click()
      await assertNavigationContains(driver, '/login')
      await fill(driver, 'email', accountA.email)
      await fill(driver, 'password', 'WrongPassword!92')
      await clickButton(driver, 'Đăng nhập')
      const message = await readAlert(driver)
      assertIncludes(message, 'không chính xác', 'Thông báo đăng nhập sai')
    },
  )

  await context.runCase('TC-AUTH-003', 'Từ chối đăng ký email đã tồn tại', async () => {
    await go(driver, `${context.baseUrl}/register`)
    await fill(driver, 'displayName', 'Tài khoản trùng')
    await fill(driver, 'email', accountA.email)
    await fill(driver, 'password', 'AnotherPassword!92')
    await clickButton(driver, 'Tạo tài khoản')
    const message = await readAlert(driver)
    assertIncludes(message, 'đã được đăng ký', 'Thông báo email trùng')
  })

  await context.runCase(
    'TC-AUTH-004',
    'Bắt buộc đăng nhập khi mở trang được bảo vệ',
    async () => {
      await go(driver, `${context.baseUrl}/calendar`)
      await assertNavigationContains(driver, '/login')
      const url = await driver.getCurrentUrl()
      assert(url.includes('returnTo'), 'URL đăng nhập phải lưu đường dẫn cần quay lại.')
    },
  )

  await context.runCase(
    'TC-AUTH-005',
    'Đăng nhập hợp lệ và trở lại đường dẫn được yêu cầu',
    async () => {
      await fill(driver, 'email', accountA.email)
      await fill(driver, 'password', accountA.password)
      await clickButton(driver, 'Đăng nhập')
      await assertNavigationContains(driver, '/calendar')
      const text = await driver.findElement(By.css('body')).getText()
      assert(
        text.includes('Lịch của hai bạn'),
        'Trang lịch phải hiển thị sau khi xác thực.',
      )
    },
  )
}
