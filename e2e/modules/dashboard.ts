import { By, until } from 'selenium-webdriver'
import { assert, assertIncludes, go, type SuiteContext } from '../support.js'

interface DashboardData {
  dashboard?: {
    couple?: { name: string; members: Array<{ displayName: string }> } | null
    daysTogether?: number | null
    upcomingEvents?: Array<{ title: string }>
  }
}

export async function runDashboardCases(context: SuiteContext): Promise<void> {
  await context.runCase(
    'TC-DASH-001',
    'Hiển thị dashboard cho hai thành viên',
    async () => {
      await go(context.driver, `${context.baseUrl}/dashboard`)
      const overview = await context.driver.wait(
        until.elementLocated(
          By.css('section[aria-label="Tổng quan không gian chung"]'),
        ),
        8_000,
        'Dashboard phải hiển thị tổng quan của không gian đã ghép đôi.',
      )
      assert(await overview.isDisplayed(), 'Tổng quan dashboard phải hiển thị.')
      const body = await context.driver.findElement(By.css('body')).getText()
      assertIncludes(body, context.coupleName, 'Tên không gian trên dashboard')
      assertIncludes(body, 'Đã ghép đôi', 'Trạng thái ghép đôi')
      assertIncludes(body, 'Thêm ngày bắt đầu yêu', 'Trạng thái chưa đặt ngày bắt đầu')

      const response = (await context.partnerDriver.executeAsyncScript(
        function getDashboard(
          done: (result: { status: number; body: DashboardData }) => void,
        ) {
          fetch('/api/v1/dashboard', { credentials: 'include' }).then(
            async (response) =>
              done({
                status: response.status,
                body: (await response.json()) as DashboardData,
              }),
          )
        },
      )) as { status: number; body: DashboardData }
      assert(
        response.status === 200,
        `Dashboard API cần HTTP 200, nhận ${response.status}.`,
      )
      const dashboard = response.body.dashboard
      assert(
        dashboard?.couple?.members.length === 2,
        'Dashboard API phải trả hai thành viên.',
      )
      assert(
        dashboard.daysTogether === null,
        'Dashboard API phải để ngày bên nhau chưa đặt cho đến khi lưu ngày bắt đầu yêu.',
      )
      const memberNames = dashboard.couple.members
        .map((member) => member.displayName)
        .join(', ')
      assertIncludes(memberNames, context.accountA.displayName, 'Thành viên A')
      assertIncludes(memberNames, context.accountB.displayName, 'Thành viên B')
    },
  )

  await context.runCase(
    'TC-RESP-001',
    'Dashboard không tràn ngang ở viewport điện thoại',
    async () => {
      await context.driver.manage().window().setRect({ width: 390, height: 844 })
      await go(context.driver, `${context.baseUrl}/dashboard`)
      const mobileNav = await context.driver.findElement(
        By.css('nav[aria-label="Điều hướng di động"]'),
      )
      assert(
        await mobileNav.isDisplayed(),
        'Thanh điều hướng mobile cần hiển thị ở viewport 390 px.',
      )
      const dimensions = (await context.driver.executeScript(
        'return { viewport: window.innerWidth, content: document.documentElement.scrollWidth }',
      )) as { viewport: number; content: number }
      assert(
        dimensions.content <= dimensions.viewport,
        `Trang bị tràn ngang trên mobile: content ${dimensions.content}px, viewport ${dimensions.viewport}px.`,
      )
      await context.driver.manage().window().setRect({ width: 1440, height: 1000 })
    },
  )
}
