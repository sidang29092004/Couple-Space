import { By } from 'selenium-webdriver'
import {
  acceptConfirm,
  apiRequest,
  assert,
  clickButton,
  fill,
  go,
  setSelect,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

interface CalendarEventRecord {
  id: string
  title: string
  visibility: 'PRIVATE' | 'SHARED'
}

interface CalendarResponse {
  events?: CalendarEventRecord[]
}

export async function runCalendarCases(context: SuiteContext): Promise<void> {
  const { driver, partnerDriver } = context
  const startDate = localDateTimeInDays(2, 18, 0)
  const endDate = localDateTimeInDays(2, 19, 0)

  await context.runCase(
    'TC-CAL-001',
    'Lưu ngày bắt đầu yêu và cập nhật đếm ngày',
    async () => {
      await go(driver, `${context.baseUrl}/calendar`)
      await fill(driver, 'relationship-start-date', context.relationshipDate)
      await clickButton(driver, 'Lưu ngày')
      await waitForBodyText(driver, 'Ngày bắt đầu yêu đã được lưu.')
      await go(driver, `${context.baseUrl}/dashboard`)
      const text = await waitForBodyText(driver, 'ngày bên nhau')
      assert(
        !text.includes('Thêm ngày bắt đầu yêu'),
        'Dashboard không còn ở trạng thái chưa đặt ngày.',
      )
    },
  )

  await context.runCase(
    'TC-CAL-002',
    'Tạo sự kiện riêng tư và ẩn khỏi thành viên kia',
    async () => {
      await go(driver, `${context.baseUrl}/calendar`)
      await setSelect(driver, 'event-kind', 'PERSONAL')
      await fill(driver, 'event-title', context.privateEventTitle)
      await fill(driver, 'event-start', startDate)
      await fill(driver, 'event-end', endDate)
      await fill(driver, 'event-location', 'Địa điểm kiểm thử')
      await setSelect(driver, 'event-visibility', 'PRIVATE')
      await clickButton(driver, 'Thêm vào lịch')
      await waitForBodyText(driver, 'Đã thêm sự kiện vào lịch.', 15_000)

      const ownerResponse = await apiRequest(driver, '/calendar/events')
      assert(
        ownerResponse.status === 200,
        `Không đọc được lịch chủ sở hữu: HTTP ${ownerResponse.status}.`,
      )
      const event = ((ownerResponse.body as CalendarResponse).events ?? []).find(
        (item) => item.title === context.privateEventTitle,
      )
      assert(event?.visibility === 'PRIVATE', 'Sự kiện phải được lưu riêng tư.')
      const partnerResponse = await apiRequest(partnerDriver, '/calendar/events')
      const partnerEvents = (partnerResponse.body as CalendarResponse).events ?? []
      assert(
        !partnerEvents.some(
          (item) => item.id === event.id || item.title === context.privateEventTitle,
        ),
        'Thành viên kia không được nhận sự kiện riêng tư.',
      )
    },
  )

  await context.runCase(
    'TC-CAL-003',
    'Tạo, chia sẻ, sửa và xóa sự kiện chung',
    async () => {
      await go(driver, `${context.baseUrl}/calendar`)
      await setSelect(driver, 'event-kind', 'SHARED')
      await fill(driver, 'event-title', context.sharedEventTitle)
      await fill(driver, 'event-start', startDate)
      await fill(driver, 'event-end', endDate)
      await fill(driver, 'event-location', 'Quán cà phê kiểm thử')
      await fill(driver, 'event-description', 'Lịch hẹn được tạo bởi Selenium.')
      await setSelect(driver, 'event-reminder', '60')
      await setSelect(driver, 'event-visibility', 'SHARED')
      await clickButton(driver, 'Thêm vào lịch')
      await waitForBodyText(driver, 'Đã thêm sự kiện vào lịch.', 15_000)
      const response = await apiRequest(partnerDriver, '/calendar/events')
      const event = ((response.body as CalendarResponse).events ?? []).find(
        (item) => item.title === context.sharedEventTitle,
      )
      assert(event, 'Thành viên kia phải thấy sự kiện chia sẻ.')

      await go(driver, `${context.baseUrl}/calendar`)
      await driver
        .findElement(By.css(`button[aria-label="Sửa ${context.sharedEventTitle}"]`))
        .click()
      const editedTitle = `${context.sharedEventTitle} đã sửa`
      await fill(driver, 'event-title', editedTitle)
      await clickButton(driver, 'Lưu thay đổi')
      await waitForBodyText(driver, 'Sự kiện đã được cập nhật.')
      const updated = await apiRequest(partnerDriver, '/calendar/events')
      assert(
        ((updated.body as CalendarResponse).events ?? []).some(
          (item) => item.title === editedTitle,
        ),
        'Bản sửa sự kiện chung phải xuất hiện với cả hai thành viên.',
      )

      await driver
        .findElement(By.css(`button[aria-label="Xóa ${editedTitle}"]`))
        .click()
      await acceptConfirm(driver)
      await waitForBodyText(driver, 'Đã xóa sự kiện.')
      const afterDelete = await apiRequest(partnerDriver, '/calendar/events')
      assert(
        !((afterDelete.body as CalendarResponse).events ?? []).some(
          (item) => item.title === editedTitle,
        ),
        'Sự kiện đã xóa không còn trong lịch thành viên.',
      )
    },
  )

  await context.runCase(
    'TC-CAL-004',
    'Từ chối ngày kết thúc trước ngày bắt đầu',
    async () => {
      const response = await apiRequest(driver, '/calendar/events', 'POST', {
        kind: 'SHARED',
        title: `${context.runId} invalid interval`,
        description: null,
        location: null,
        startsAt: new Date(`${startDate}:00`).toISOString(),
        endsAt: new Date(`${startDate}:00`).toISOString(),
        reminderMinutes: null,
        visibility: 'SHARED',
      })
      assert(
        response.status === 400,
        `Khoảng thời gian sai phải nhận HTTP 400, nhận ${response.status}.`,
      )
    },
  )

  await context.runCase(
    'TC-CAL-005',
    'Từ chối ngày bắt đầu yêu trong tương lai',
    async () => {
      const future = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10)
      const response = await apiRequest(
        driver,
        '/couples/me/relationship-date',
        'PATCH',
        {
          relationshipStartDate: future,
        },
      )
      assert(
        response.status === 400,
        `Ngày tương lai phải nhận HTTP 400, nhận ${response.status}.`,
      )
      const dashboard = await apiRequest(driver, '/dashboard')
      assert(
        (dashboard.body as { dashboard?: { daysTogether?: number } }).dashboard
          ?.daysTogether !== null,
        'Dữ liệu ngày bắt đầu yêu hợp lệ trước đó phải được giữ nguyên.',
      )
    },
  )

  await context.runCase(
    'TC-CAL-006',
    'Xóa ghi chú lịch riêng tư do chính chủ tạo',
    async () => {
      const ownerResponse = await apiRequest(driver, '/calendar/events')
      const privateEvent = ((ownerResponse.body as CalendarResponse).events ?? []).find(
        (item) => item.title === context.privateEventTitle,
      )
      assert(privateEvent, 'Không thấy sự kiện riêng tư cần dọn sau khi kiểm tra.')
      const removed = await apiRequest(
        driver,
        `/calendar/events/${privateEvent.id}`,
        'DELETE',
      )
      assert(
        removed.status === 204,
        `Chủ sở hữu phải xóa được sự kiện của mình, nhận HTTP ${removed.status}.`,
      )
    },
  )
}

function localDateTimeInDays(days: number, hour: number, minute: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, minute, 0, 0)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
