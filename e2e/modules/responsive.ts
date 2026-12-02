import { By } from 'selenium-webdriver'
import {
  apiRequest,
  assert,
  assertNavigationContains,
  clickButton,
  fill,
  waitForBodyText,
  setSelect,
  type SuiteContext,
} from '../support.js'

interface MemoryRecord {
  id: string
  title: string
  visibility: 'PRIVATE' | 'SHARED'
}

interface CalendarEventRecord {
  id: string
  title: string
  visibility: 'PRIVATE' | 'SHARED'
  reminderMinutes: number | null
}

interface AlbumRecord {
  id: string
  name: string
  visibility: 'PRIVATE' | 'SHARED'
}

interface PhotoRecord {
  caption: string | null
}

export async function runResponsiveCases(context: SuiteContext): Promise<void> {
  await context.runCase(
    'TC-RESP-002',
    'Đăng nhập, điều hướng và thao tác MVP trên mobile',
    async () => {
      const { driver, partnerDriver } = context
      const mobileMemoryTitle = `Mobile journal ${context.runId}`
      const mobileEventTitle = `Mobile event ${context.runId}`
      const mobileAlbumName = `Mobile album ${context.runId}`
      const mobilePhotoCaption = `Mobile photo ${context.runId}`
      let memoryId = ''
      let eventId = ''
      let albumId = ''

      await driver.manage().window().setRect({ width: 390, height: 844 })

      try {
        await goToPage(context, '/dashboard', 'Không gian của bạn')
        await assertMobileNavigation(driver)
        await driver.findElement(By.css('button[aria-label="Đăng xuất"]')).click()
        await assertNavigationContains(driver, '/login')
        await waitForBodyText(driver, 'Đăng nhập')
        await assertNoHorizontalOverflow(driver, 'Đăng nhập mobile')

        await fill(driver, 'email', context.accountA.email)
        await fill(driver, 'password', context.accountA.password)
        await clickMobileButton(driver, 'Đăng nhập')
        await assertNavigationContains(driver, '/dashboard')
        await waitForBodyText(driver, 'Không gian của bạn')
        await assertNoHorizontalOverflow(driver, 'Dashboard mobile')

        await openMobileNavPage(driver, 'Ghi nhớ', 'Ghi nhớ & nhật ký')
        await setSelect(driver, 'memory-kind', 'JOURNAL')
        await fill(driver, 'memory-title', mobileMemoryTitle)
        await fill(driver, 'memory-category', 'Kiểm thử mobile')
        await fill(driver, 'memory-content', 'Nhật ký riêng tư được tạo trên mobile.')
        await setSelect(driver, 'memory-visibility', 'PRIVATE')
        await clickMobileButton(driver, 'Lưu ghi nhớ')
        await waitForBodyText(driver, 'Đã lưu ghi nhớ mới.')
        await waitForBodyText(driver, mobileMemoryTitle)

        const ownerMemories = await apiRequest(driver, '/memories?kind=JOURNAL')
        const memory = (
          (ownerMemories.body as { memories?: MemoryRecord[] }).memories ?? []
        ).find((entry) => entry.title === mobileMemoryTitle)
        assert(
          memory?.visibility === 'PRIVATE',
          'Nhật ký mobile phải được lưu riêng tư.',
        )
        memoryId = memory.id
        const partnerMemories = await apiRequest(
          partnerDriver,
          '/memories?kind=JOURNAL',
        )
        assert(
          !(
            (partnerMemories.body as { memories?: MemoryRecord[] }).memories ?? []
          ).some((entry) => entry.id === memoryId),
          'Nhật ký riêng tư tạo trên mobile không được lộ cho thành viên kia.',
        )

        await openMobileNavPage(driver, 'Lịch chung', 'Lịch của hai bạn')
        const [eventStartsAt, eventEndsAt] = localDateTimesInDays(2, 18, 19)
        await setSelect(driver, 'event-kind', 'SHARED')
        await fill(driver, 'event-title', mobileEventTitle)
        await fill(driver, 'event-start', eventStartsAt)
        await fill(driver, 'event-end', eventEndsAt)
        await setSelect(driver, 'event-reminder', '60')
        await setSelect(driver, 'event-visibility', 'SHARED')
        await clickMobileButton(driver, 'Thêm vào lịch')
        await waitForBodyText(driver, 'Đã thêm sự kiện vào lịch.')

        const partnerEvents = await apiRequest(partnerDriver, '/calendar/events')
        const event = (
          (partnerEvents.body as { events?: CalendarEventRecord[] }).events ?? []
        ).find((entry) => entry.title === mobileEventTitle)
        assert(
          event,
          'Sự kiện chia sẻ tạo trên mobile phải hiển thị cho thành viên kia.',
        )
        assert(
          event.reminderMinutes === 60,
          'Thiết lập nhắc lịch phải được giữ nguyên khi tạo trên mobile.',
        )
        eventId = event.id

        await openMobileNavPage(driver, 'Album ảnh', 'Album ảnh & nhật ký')
        await fill(driver, 'album-name', mobileAlbumName)
        await fill(driver, 'album-description', 'Album được tạo trên mobile.')
        await setSelect(driver, 'album-visibility', 'PRIVATE')
        await clickMobileButton(driver, 'Tạo album')
        await waitForBodyText(driver, 'Đã tạo album riêng tư.')

        const ownerAlbums = await apiRequest(driver, '/albums')
        const album = (
          (ownerAlbums.body as { albums?: AlbumRecord[] }).albums ?? []
        ).find((entry) => entry.name === mobileAlbumName)
        assert(album?.visibility === 'PRIVATE', 'Album mobile phải được lưu riêng tư.')
        albumId = album.id

        await fill(driver, 'photo-caption', mobilePhotoCaption)
        await driver.findElement(By.id('photo-file')).sendKeys(context.photoPath)
        await clickMobileButton(driver, 'Thêm ảnh')
        await waitForBodyText(driver, 'Ảnh đã được thêm vào album.')
        const photos = await apiRequest(driver, `/albums/${albumId}/photos`)
        assert(
          ((photos.body as { photos?: PhotoRecord[] }).photos ?? []).some(
            (photo) => photo.caption === mobilePhotoCaption,
          ),
          'Ảnh tải lên từ giao diện mobile phải xuất hiện trong album.',
        )
        const partnerAlbums = await apiRequest(partnerDriver, '/albums')
        assert(
          !((partnerAlbums.body as { albums?: AlbumRecord[] }).albums ?? []).some(
            (entry) => entry.id === albumId,
          ),
          'Album riêng tư tạo trên mobile không được lộ cho thành viên kia.',
        )

        await openMobileNavPage(driver, 'Hồ sơ', 'Hồ sơ của bạn')
        await driver.findElement(By.id('profile-display-name'))
        await waitForBodyText(driver, 'Quyền riêng tư')
        await assertNoHorizontalOverflow(driver, 'Hồ sơ mobile')
      } finally {
        if (albumId) await apiRequest(driver, `/albums/${albumId}`, 'DELETE')
        if (eventId) await apiRequest(driver, `/calendar/events/${eventId}`, 'DELETE')
        if (memoryId) await apiRequest(driver, `/memories/${memoryId}`, 'DELETE')
        await driver.manage().window().setRect({ width: 1440, height: 1000 })
      }

      await goToPage(context, '/dashboard', 'Không gian của bạn')
      const desktopNav = await driver.findElement(
        By.css('nav[aria-label="Điều hướng chính"]'),
      )
      assert(
        await desktopNav.isDisplayed(),
        'Điều hướng desktop phải hiển thị ở viewport lớn.',
      )
      const mobileNav = await driver.findElement(
        By.css('nav[aria-label="Điều hướng di động"]'),
      )
      assert(
        !(await mobileNav.isDisplayed()),
        'Điều hướng mobile phải ẩn ở viewport desktop.',
      )
      await assertNoHorizontalOverflow(driver, 'Dashboard desktop')
    },
  )
}

async function goToPage(
  context: SuiteContext,
  path: string,
  heading: string,
): Promise<void> {
  await context.driver.get(`${context.baseUrl}${path}`)
  await waitForBodyText(context.driver, heading)
}

async function openMobileNavPage(
  driver: SuiteContext['driver'],
  label: string,
  heading: string,
): Promise<void> {
  await driver
    .findElement(
      By.css(`nav[aria-label="Điều hướng di động"] a[aria-label="${label}"]`),
    )
    .click()
  await waitForBodyText(driver, heading)
  await assertMobileNavigation(driver)
  await assertNoHorizontalOverflow(driver, heading)
}

async function assertMobileNavigation(driver: SuiteContext['driver']): Promise<void> {
  const mobileNav = await driver.findElement(
    By.css('nav[aria-label="Điều hướng di động"]'),
  )
  assert(await mobileNav.isDisplayed(), 'Điều hướng mobile phải hiển thị.')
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
  assert(
    !overlapsMobileNav,
    `Nút “${label}” vẫn bị điều hướng mobile che sau khi cuộn vào vùng nhìn thấy.`,
  )
  await clickButton(driver, label)
}

async function assertNoHorizontalOverflow(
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

function localDateTimesInDays(
  days: number,
  startHour: number,
  endHour: number,
): [string, string] {
  const start = new Date()
  start.setDate(start.getDate() + days)
  start.setHours(startHour, 0, 0, 0)
  const end = new Date(start)
  end.setHours(endHour, 0, 0, 0)
  const pad = (value: number) => String(value).padStart(2, '0')
  const localInputValue = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  return [localInputValue(start), localInputValue(end)]
}
