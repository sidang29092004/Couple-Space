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

export async function runCoupleCases(context: SuiteContext): Promise<void> {
  const { driver, partnerDriver } = context

  await context.runCase('TC-COUPLE-001', 'Tạo không gian cặp đôi', async () => {
    await go(driver, `${context.baseUrl}/dashboard`)
    await fill(driver, 'couple-name', context.coupleName)
    await clickButton(driver, 'Tạo không gian')
    await waitForBodyText(driver, context.coupleName)
    const text = await driver.findElement(By.css('body')).getText()
    assertIncludes(text, 'Đang chờ người ấy', 'Trạng thái không gian mới')
  })

  await context.runCase(
    'TC-COUPLE-002',
    'Từ chối tạo không gian thứ hai cho cùng tài khoản',
    async () => {
      const response = await apiRequest(driver, '/couples', 'POST', {
        name: `${context.coupleName} duplicate`,
      })
      assert(
        response.status === 409,
        `Mong đợi HTTP 409, nhận ${response.status}: ${JSON.stringify(response.body)}`,
      )
    },
  )

  await context.runCase(
    'TC-COUPLE-003',
    'Tạo lời mời có thể dùng một lần',
    async () => {
      await clickButton(driver, 'Tạo liên kết mời')
      const inviteInput = await driver.wait(
        async () => {
          const input = await driver.findElements(By.id('invite-url'))
          return input.length ? input[0] : false
        },
        8_000,
        'Không thấy liên kết mời được tạo.',
      )
      context.inviteUrl = (await inviteInput.getAttribute('value')) ?? ''
      assert(
        context.inviteUrl.startsWith(`${context.baseUrl}/invite/`),
        'URL mời sai định dạng.',
      )
      assertIncludes(
        await driver.findElement(By.css('body')).getText(),
        'chỉ hiển thị lần này',
        'Thông báo liên kết bí mật',
      )
    },
  )

  await context.runCase(
    'TC-COUPLE-004',
    'Thu hồi lời mời và chặn token đã thu hồi',
    async () => {
      const revokedInviteUrl = context.inviteUrl
      await go(driver, `${context.baseUrl}/dashboard`)
      await waitForBodyText(driver, context.coupleName)
      await clickButton(driver, 'Thu hồi liên kết cũ')
      await waitForBodyText(driver, 'Liên kết cũ đã bị thu hồi')
      await go(driver, revokedInviteUrl)
      const message = await readAlert(driver)
      assert(
        message.includes('không tồn tại') ||
          message.includes('hết hạn') ||
          message.includes('thu hồi') ||
          message.includes('không còn hiệu lực'),
        `Lời mời đã thu hồi phải bị từ chối, nhận: ${message}`,
      )
    },
  )

  await context.runCase(
    'TC-COUPLE-005',
    'Không cho người mời tự chấp nhận lời mời',
    async () => {
      await go(driver, `${context.baseUrl}/dashboard`)
      await clickButton(driver, 'Tạo liên kết mời')
      const inviteInput = await driver.wait(
        async () => {
          const input = await driver.findElements(By.id('invite-url'))
          return input.length ? input[0] : false
        },
        8_000,
        'Không tạo được liên kết mời mới.',
      )
      context.inviteUrl = (await inviteInput.getAttribute('value')) ?? ''
      await go(driver, context.inviteUrl)
      await waitForBodyText(driver, context.coupleName)
      const buttons = await driver.findElements(
        By.xpath('//button[normalize-space(.)="Chấp nhận lời mời"]'),
      )
      assert(
        buttons.length === 0,
        'Người tạo không được có nút chấp nhận lời mời của chính mình.',
      )
    },
  )

  await context.runCase(
    'TC-AUTH-006',
    'Đăng ký tài khoản thành viên được mời',
    async () => {
      await go(partnerDriver, `${context.baseUrl}/register`)
      await fill(partnerDriver, 'displayName', context.accountB.displayName)
      await fill(partnerDriver, 'birthDate', context.accountB.birthDate)
      await fill(partnerDriver, 'email', context.accountB.email)
      await fill(partnerDriver, 'password', context.accountB.password)
      await clickButton(partnerDriver, 'Tạo tài khoản')
      await assertNavigationContains(partnerDriver, '/dashboard')
    },
    partnerDriver,
  )

  await context.runCase(
    'TC-COUPLE-007',
    'Thành viên được mời có thể từ chối lời mời',
    async () => {
      await go(partnerDriver, context.inviteUrl)
      await waitForBodyText(partnerDriver, context.coupleName)
      await clickButton(partnerDriver, 'Từ chối')
      await assertNavigationContains(partnerDriver, '/dashboard')
      await waitForBodyText(partnerDriver, 'Tạo không gian của hai bạn')
    },
    partnerDriver,
  )

  await context.runCase(
    'TC-COUPLE-008',
    'Thành viên thứ hai chấp nhận lời mời hợp lệ',
    async () => {
      await go(driver, `${context.baseUrl}/dashboard`)
      await clickButton(driver, 'Tạo liên kết mời')
      const inviteInput = await driver.wait(
        async () => {
          const input = await driver.findElements(By.id('invite-url'))
          return input.length ? input[0] : false
        },
        8_000,
        'Không tạo được liên kết mới sau khi lời mời trước bị từ chối.',
      )
      context.inviteUrl = (await inviteInput.getAttribute('value')) ?? ''
      await go(partnerDriver, context.inviteUrl)
      await waitForBodyText(partnerDriver, context.coupleName)
      await clickButton(partnerDriver, 'Chấp nhận lời mời')
      await assertNavigationContains(partnerDriver, '/dashboard')
      const text = await waitForBodyText(partnerDriver, 'Đã ghép đôi')
      assertIncludes(text, context.accountA.displayName, 'Tên người mời')
      assertIncludes(text, context.accountB.displayName, 'Tên người được mời')
    },
  )

  await context.runCase(
    'TC-COUPLE-009',
    'Chặn việc dùng lại lời mời đã chấp nhận',
    async () => {
      await go(partnerDriver, context.inviteUrl)
      const message = await readAlert(partnerDriver)
      assertIncludes(message, 'không còn hiệu lực', 'Lời mời đã được dùng')
      const acceptButton = await partnerDriver.findElements(
        By.xpath('//button[normalize-space(.)="Chấp nhận lời mời"]'),
      )
      assert(acceptButton.length === 0, 'Lời mời đã dùng không được chấp nhận lần nữa.')
    },
    partnerDriver,
  )
}
