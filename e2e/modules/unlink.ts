import { By } from 'selenium-webdriver'
import {
  assert,
  assertNoText,
  clickButton,
  go,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

export async function runUnlinkCases(context: SuiteContext): Promise<void> {
  await context.runCase(
    'TC-COUPLE-010',
    'Hủy thao tác kết thúc để giữ nguyên không gian',
    async () => {
      await go(context.driver, `${context.baseUrl}/dashboard`)
      await clickButton(context.driver, 'Hủy liên kết')
      const dialog = await context.driver.wait(
        async () => {
          const items = await context.driver.findElements(By.css('[role="dialog"]'))
          return items.length ? items[0] : false
        },
        5_000,
        'Hộp xác nhận hủy liên kết không hiển thị.',
      )
      assert(await dialog.isDisplayed(), 'Hộp xác nhận cần hiển thị.')
      await clickButton(context.driver, 'Giữ không gian')
      await assertNoText(
        context.driver,
        'Kết thúc không gian này?',
        'Hộp xác nhận sau khi hủy thao tác',
      )
      await waitForBodyText(context.driver, context.coupleName)
    },
  )

  await context.runCase(
    'TC-COUPLE-011',
    'Xác nhận hủy liên kết và kết thúc không gian cho cả hai',
    async () => {
      await clickButton(context.driver, 'Hủy liên kết')
      await clickButton(context.driver, 'Xác nhận hủy liên kết')
      await waitForBodyText(context.driver, 'Không gian cũ đã kết thúc.')
      await waitForBodyText(context.driver, 'Tạo không gian của hai bạn')
      await go(context.partnerDriver, `${context.baseUrl}/dashboard`)
      await waitForBodyText(context.partnerDriver, 'Tạo không gian của hai bạn')
      const partnerText = await context.partnerDriver
        .findElement(By.css('body'))
        .getText()
      assertNoTextFromString(
        partnerText,
        context.coupleName,
        'Dashboard người còn lại sau hủy liên kết',
      )
      assert(
        partnerText.includes('Tạo không gian của hai bạn'),
        'Thành viên còn lại phải trở về trạng thái chưa ghép đôi.',
      )
    },
  )
}

function assertNoTextFromString(
  actual: string,
  unexpected: string,
  label: string,
): void {
  assert(!actual.includes(unexpected), `${label}: vẫn thấy ${unexpected}.`)
}
