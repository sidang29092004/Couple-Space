import { By } from 'selenium-webdriver'
import {
  assert,
  assertIncludes,
  assertNavigationContains,
  apiRequest,
  clickButton,
  fill,
  go,
  readAlert,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

interface DashboardResponse {
  dashboard?: {
    generatedDates?: Array<{ title: string }>
  }
}

export async function runProfileCases(context: SuiteContext): Promise<void> {
  const { driver, partnerDriver, accountA } = context

  await context.runCase(
    'TC-PROFILE-001',
    'Cập nhật tên hiển thị và ngày sinh',
    async () => {
      await go(driver, `${context.baseUrl}/profile`)
      const updatedName = `${accountA.displayName} đã sửa`
      await fill(driver, 'profile-display-name', updatedName)
      await fill(driver, 'profile-birth-date', accountA.birthDate)
      await clickButton(driver, 'Lưu thay đổi')
      await waitForBodyText(driver, 'Hồ sơ đã được cập nhật.')
      context.accountA.displayName = updatedName
    },
  )

  await context.runCase(
    'TC-PROFILE-002',
    'Ngày sinh mặc định riêng tư và chỉ chia sẻ sau khi bật',
    async () => {
      await go(driver, `${context.baseUrl}/profile`)
      const sharingToggle = await driver.findElement(By.css('input[type="checkbox"]'))
      assert(
        !(await sharingToggle.isSelected()),
        'Chia sẻ ngày sinh phải mặc định tắt.',
      )

      const before = await apiRequest(partnerDriver, '/dashboard')
      assert(
        before.status === 200,
        `Không đọc được dashboard thành viên: HTTP ${before.status}.`,
      )
      const beforeDates =
        (before.body as DashboardResponse).dashboard?.generatedDates ?? []
      assert(
        !beforeDates.some(
          (item) => item.title === `Sinh nhật ${context.accountA.displayName}`,
        ),
        'Dashboard thành viên không được thấy ngày sinh trước khi có đồng ý.',
      )

      await sharingToggle.click()
      await waitForBodyText(driver, 'Thiết lập riêng tư đã được cập nhật.')
      const shared = await apiRequest(partnerDriver, '/dashboard')
      const sharedDates =
        (shared.body as DashboardResponse).dashboard?.generatedDates ?? []
      assert(
        sharedDates.some(
          (item) => item.title === `Sinh nhật ${context.accountA.displayName}`,
        ),
        'Dashboard thành viên phải nhận ngày sinh sau khi bật chia sẻ.',
      )

      await sharingToggle.click()
      await waitForBodyText(driver, 'Thiết lập riêng tư đã được cập nhật.')
      const revoked = await apiRequest(partnerDriver, '/dashboard')
      const revokedDates =
        (revoked.body as DashboardResponse).dashboard?.generatedDates ?? []
      assert(
        !revokedDates.some(
          (item) => item.title === `Sinh nhật ${context.accountA.displayName}`,
        ),
        'Ngày sinh phải biến mất khỏi dashboard sau khi thu hồi chia sẻ.',
      )
    },
  )

  await context.runCase(
    'TC-PROFILE-003',
    'Từ chối đổi mật khẩu khi mật khẩu hiện tại sai',
    async () => {
      await fill(driver, 'current-password', 'DefinitelyWrong!92')
      await fill(driver, 'new-password', 'NewValidPassword!92')
      await fill(driver, 'confirm-password', 'NewValidPassword!92')
      await clickButton(driver, 'Cập nhật mật khẩu')
      const message = await readAlert(driver)
      assertIncludes(
        message,
        'Mật khẩu hiện tại không chính xác',
        'Thông báo mật khẩu hiện tại sai',
      )
    },
  )

  await context.runCase(
    'TC-PROFILE-004',
    'Đổi mật khẩu hợp lệ và đăng nhập lại',
    async () => {
      await fill(driver, 'current-password', accountA.password)
      await fill(driver, 'new-password', 'UpdatedPassword!92')
      await fill(driver, 'confirm-password', 'UpdatedPassword!92')
      await clickButton(driver, 'Cập nhật mật khẩu')
      await waitForBodyText(driver, 'Mật khẩu đã được đổi.')
      await driver.findElement(By.css('button[aria-label="Đăng xuất"]')).click()
      await assertNavigationContains(driver, '/login')

      await fill(driver, 'email', accountA.email)
      await fill(driver, 'password', accountA.password)
      await clickButton(driver, 'Đăng nhập')
      assertIncludes(
        await readAlert(driver),
        'không chính xác',
        'Mật khẩu cũ bị vô hiệu hóa',
      )

      await fill(driver, 'password', 'UpdatedPassword!92')
      await clickButton(driver, 'Đăng nhập')
      await driver.wait(
        async () =>
          (await driver.findElements(By.css('button[aria-label="Đăng xuất"]'))).length >
          0,
        8_000,
        'Đăng nhập lại bằng mật khẩu mới phải tạo phiên đã xác thực.',
      )
      const currentUrl = await driver.getCurrentUrl()
      assert(
        !currentUrl.includes('/login'),
        'Đăng nhập hợp lệ không được ở lại trang đăng nhập.',
      )
      context.accountA.password = 'UpdatedPassword!92'
    },
  )
}
