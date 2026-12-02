import { By } from 'selenium-webdriver'
import {
  acceptConfirm,
  apiRequest,
  assert,
  clickButton,
  fill,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

interface CycleRecord {
  id: string
  periodStartDate: string
  periodEndDate: string | null
}

interface CyclesResponse {
  cycles?: CycleRecord[]
}

export async function runLoveCareCases(context: SuiteContext): Promise<void> {
  await context.runCase(
    'TC-CARE-001',
    'Ghi, cập nhật và xóa lịch sử chu kỳ riêng tư',
    async () => {
      const { driver, partnerDriver } = context
      const startDate = dateDaysAgo(42)
      const endDate = dateDaysAfter(startDate, 5)
      let cycleId = ''

      await driver.manage().window().setRect({ width: 390, height: 844 })
      try {
        await driver.get(`${context.baseUrl}/dashboard`)
        await waitForBodyText(driver, 'Love Care')
        const loveCareLink = await driver.findElement(By.css('a[href="/love-care"]'))
        await driver.executeScript(
          'arguments[0].scrollIntoView({ block: "center" })',
          loveCareLink,
        )
        await assertNotCoveredByMobileNav(driver, loveCareLink, 'Mở Love Care')
        await loveCareLink.click()
        await waitForBodyText(driver, 'Lịch sử chu kỳ')
        await assertMobileLayout(driver, 'Love Care mobile')
        const mobileNav = await driver.findElement(
          By.css('nav[aria-label="Điều hướng di động"]'),
        )
        assert(
          await mobileNav.isDisplayed(),
          'Điều hướng mobile phải hiển thị trên Love Care.',
        )

        await fill(driver, 'cycle-start-date', startDate)
        await clickMobileButton(driver, 'Lưu chu kỳ')
        await waitForBodyText(driver, 'Chu kỳ đã được lưu riêng tư.')

        const ownerCycles = await apiRequest(driver, '/love-care/cycles')
        const cycle = ((ownerCycles.body as CyclesResponse).cycles ?? []).find(
          (entry) => entry.periodStartDate === startDate,
        )
        assert(cycle, 'Chủ tài khoản phải thấy chu kỳ vừa ghi.')
        assert(cycle.periodEndDate === null, 'Ngày kết thúc chưa nhập phải để trống.')
        cycleId = cycle.id

        const partnerCycles = await apiRequest(partnerDriver, '/love-care/cycles')
        assert(
          !((partnerCycles.body as CyclesResponse).cycles ?? []).some(
            (entry) => entry.id === cycleId,
          ),
          'Thành viên kia không được xem dữ liệu chu kỳ riêng tư.',
        )

        const partnerUpdate = await apiRequest(
          partnerDriver,
          `/love-care/cycles/${cycleId}/end`,
          'PATCH',
          { periodEndDate: endDate },
        )
        assert(
          partnerUpdate.status === 404,
          `Thành viên kia không được cập nhật chu kỳ riêng tư, nhận HTTP ${partnerUpdate.status}.`,
        )
        const partnerDelete = await apiRequest(
          partnerDriver,
          `/love-care/cycles/${cycleId}`,
          'DELETE',
        )
        assert(
          partnerDelete.status === 404,
          `Thành viên kia không được xóa chu kỳ riêng tư, nhận HTTP ${partnerDelete.status}.`,
        )
        const afterDeniedActions = await apiRequest(driver, '/love-care/cycles')
        assert(
          ((afterDeniedActions.body as CyclesResponse).cycles ?? []).some(
            (entry) => entry.id === cycleId && entry.periodEndDate === null,
          ),
          'Yêu cầu không có quyền không được thay đổi bản ghi của chủ tài khoản.',
        )

        await fill(driver, `cycle-end-${cycleId}`, endDate)
        await clickMobileButton(driver, 'Lưu ngày kết thúc')
        await waitForBodyText(driver, 'Ngày kết thúc đã được cập nhật.')
        const updatedCycles = await apiRequest(driver, '/love-care/cycles')
        assert(
          ((updatedCycles.body as CyclesResponse).cycles ?? []).some(
            (entry) => entry.id === cycleId && entry.periodEndDate === endDate,
          ),
          'Ngày kết thúc phải được lưu vào lịch sử chu kỳ.',
        )

        const invalidEndDate = await apiRequest(
          driver,
          `/love-care/cycles/${cycleId}/end`,
          'PATCH',
          { periodEndDate: dateDaysAgo(50) },
        )
        assert(
          invalidEndDate.status === 400,
          `Ngày kết thúc trước ngày bắt đầu phải nhận HTTP 400, nhận ${invalidEndDate.status}.`,
        )

        const futureStartDate = await apiRequest(driver, '/love-care/cycles', 'POST', {
          periodStartDate: dateDaysAfter(todayInputValue(), 1),
        })
        assert(
          futureStartDate.status === 400,
          `Ngày bắt đầu trong tương lai phải nhận HTTP 400, nhận ${futureStartDate.status}.`,
        )

        const deleteButton = await driver.findElement(
          By.css(`button[aria-label="Xóa chu kỳ bắt đầu ${startDate}"]`),
        )
        await driver.executeScript(
          'arguments[0].scrollIntoView({ block: "center" })',
          deleteButton,
        )
        await assertNotCoveredByMobileNav(driver, deleteButton, 'Xóa chu kỳ')
        await deleteButton.click()
        await acceptConfirm(driver)
        await waitForBodyText(driver, 'Bản ghi chu kỳ đã được xóa.')
        await waitForBodyText(driver, 'Chưa có dữ liệu chu kỳ')
        const afterDelete = await apiRequest(driver, '/love-care/cycles')
        assert(
          !((afterDelete.body as CyclesResponse).cycles ?? []).some(
            (entry) => entry.id === cycleId,
          ),
          'Bản ghi đã xóa không còn trong lịch sử.',
        )
        cycleId = ''
      } finally {
        if (cycleId) {
          const cleanup = await apiRequest(
            driver,
            `/love-care/cycles/${cycleId}`,
            'DELETE',
          )
          assert(
            cleanup.status === 204 || cleanup.status === 404,
            `Không thể dọn bản ghi thử nghiệm, nhận HTTP ${cleanup.status}.`,
          )
        }
        await driver.manage().window().setRect({ width: 1440, height: 1000 })
      }

      await driver.get(`${context.baseUrl}/love-care`)
      await waitForBodyText(driver, 'Lịch sử chu kỳ')
      const desktopNav = await driver.findElement(
        By.css('nav[aria-label="Điều hướng chính"]'),
      )
      assert(await desktopNav.isDisplayed(), 'Love Care phải dùng được ở desktop.')
      const mobileNav = await driver.findElement(
        By.css('nav[aria-label="Điều hướng di động"]'),
      )
      assert(!(await mobileNav.isDisplayed()), 'Điều hướng mobile phải ẩn ở desktop.')
      await assertMobileLayout(driver, 'Love Care desktop')
    },
  )
}

async function clickMobileButton(
  driver: SuiteContext['driver'],
  label: string,
): Promise<void> {
  const button = await driver.findElement(
    By.xpath(`//button[normalize-space(.)="${label}"]`),
  )
  await driver.executeScript('arguments[0].scrollIntoView({ block: "center" })', button)
  const overlapsMobileNav = (await driver.executeScript(
    `const button = arguments[0].getBoundingClientRect();
     const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
     if (!nav) return false;
     const bar = nav.getBoundingClientRect();
     return button.bottom > bar.top && button.top < bar.bottom && button.right > bar.left && button.left < bar.right;`,
    button,
  )) as boolean
  assert(!overlapsMobileNav, `Nút “${label}” bị điều hướng mobile che sau khi cuộn.`)
  await clickButton(driver, label)
}

async function assertMobileLayout(
  driver: SuiteContext['driver'],
  page: string,
): Promise<void> {
  const dimensions = (await driver.executeScript(
    'return { viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }',
  )) as { viewport: number; content: number }
  assert(
    dimensions.content <= dimensions.viewport,
    `${page} bị tràn ngang: nội dung ${dimensions.content}px, viewport ${dimensions.viewport}px.`,
  )
}

async function assertNotCoveredByMobileNav(
  driver: SuiteContext['driver'],
  element: Awaited<ReturnType<SuiteContext['driver']['findElement']>>,
  label: string,
): Promise<void> {
  const overlapsMobileNav = (await driver.executeScript(
    `const element = arguments[0].getBoundingClientRect();
     const nav = document.querySelector('nav[aria-label="Điều hướng di động"]');
     if (!nav) return false;
     const bar = nav.getBoundingClientRect();
     return element.bottom > bar.top && element.top < bar.bottom && element.right > bar.left && element.left < bar.right;`,
    element,
  )) as boolean
  assert(!overlapsMobileNav, `${label} bị điều hướng mobile che.`)
}

function dateDaysAgo(days: number): string {
  return dateDaysAfter(todayInputValue(), -days)
}

function dateDaysAfter(dateValue: string, days: number): string {
  const date = new Date(`${dateValue}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}
