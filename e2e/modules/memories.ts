import { By } from 'selenium-webdriver'
import {
  acceptConfirm,
  apiRequest,
  assert,
  assertNoText,
  clickButton,
  fill,
  go,
  setSelect,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

interface MemoryRecord {
  id: string
  title: string
  visibility: 'PRIVATE' | 'SHARED'
}

interface MemoriesResponse {
  memories?: MemoryRecord[]
}

export async function runMemoryCases(context: SuiteContext): Promise<void> {
  const { driver, partnerDriver } = context

  await context.runCase('TC-MEM-001', 'Tạo ghi nhớ riêng tư', async () => {
    await go(driver, `${context.baseUrl}/memories`)
    await setSelect(driver, 'memory-kind', 'PREFERENCE')
    await fill(driver, 'memory-title', context.privateMemoryTitle)
    await fill(driver, 'memory-category', 'Món ăn')
    await fill(driver, 'memory-content', 'Thích món ăn thử nghiệm của bộ Selenium.')
    await setSelect(driver, 'memory-visibility', 'PRIVATE')
    await clickButton(driver, 'Lưu ghi nhớ')
    await waitForBodyText(driver, context.privateMemoryTitle)
    await waitForBodyText(driver, 'Đã lưu ghi nhớ mới.')
  })

  await context.runCase(
    'TC-MEM-002',
    'Không hiển thị ghi nhớ riêng tư với thành viên còn lại',
    async () => {
      const ownerResponse = await apiRequest(driver, '/memories?kind=PREFERENCE')
      assert(
        ownerResponse.status === 200,
        `Không tải được ghi nhớ chủ sở hữu: HTTP ${ownerResponse.status}.`,
      )
      const ownerMemories = (ownerResponse.body as MemoriesResponse).memories ?? []
      const privateEntry = ownerMemories.find(
        (item) => item.title === context.privateMemoryTitle,
      )
      assert(privateEntry, 'Không tìm thấy ghi nhớ riêng tư vừa tạo qua API.')
      assert(
        privateEntry.visibility === 'PRIVATE',
        'Ghi nhớ phải được lưu ở chế độ riêng tư.',
      )

      const partnerResponse = await apiRequest(
        partnerDriver,
        '/memories?kind=PREFERENCE',
      )
      assert(
        partnerResponse.status === 200,
        `Thành viên không đọc được danh sách ghi nhớ: HTTP ${partnerResponse.status}.`,
      )
      const partnerMemories = (partnerResponse.body as MemoriesResponse).memories ?? []
      assert(
        !partnerMemories.some(
          (item) =>
            item.id === privateEntry.id || item.title === context.privateMemoryTitle,
        ),
        'API không được trả ghi nhớ riêng tư cho thành viên còn lại.',
      )
      await go(partnerDriver, `${context.baseUrl}/memories`)
      await assertNoText(
        partnerDriver,
        context.privateMemoryTitle,
        'Giao diện thành viên',
      )
    },
    partnerDriver,
  )

  await context.runCase('TC-MEM-003', 'Tạo và chia sẻ ghi nhớ chung', async () => {
    await go(driver, `${context.baseUrl}/memories`)
    await setSelect(driver, 'memory-kind', 'NOTE')
    await fill(driver, 'memory-title', context.sharedMemoryTitle)
    await fill(driver, 'memory-category', 'Kiểm thử')
    await fill(
      driver,
      'memory-content',
      'Nội dung chia sẻ được tạo từ giao diện Couple Space.',
    )
    await setSelect(driver, 'memory-visibility', 'SHARED')
    await clickButton(driver, 'Lưu ghi nhớ')
    await waitForBodyText(driver, context.sharedMemoryTitle)

    await go(partnerDriver, `${context.baseUrl}/memories`)
    await waitForBodyText(partnerDriver, context.sharedMemoryTitle)
    await assertNoText(
      partnerDriver,
      context.privateMemoryTitle,
      'Quyền riêng tư ghi nhớ',
    )
  })

  await context.runCase(
    'TC-MEM-004',
    'Chặn thành viên xóa mục chia sẻ không do mình tạo',
    async () => {
      const ownerResponse = await apiRequest(driver, '/memories')
      const ownerMemories = (ownerResponse.body as MemoriesResponse).memories ?? []
      const sharedEntry = ownerMemories.find(
        (item) => item.title === context.sharedMemoryTitle,
      )
      assert(sharedEntry, 'Không tìm thấy ghi nhớ chung cần kiểm tra quyền.')
      const denied = await apiRequest(
        partnerDriver,
        `/memories/${sharedEntry.id}`,
        'DELETE',
      )
      assert(
        denied.status === 403 || denied.status === 404,
        `Xóa ghi nhớ của người khác phải bị từ chối, nhận HTTP ${denied.status}.`,
      )
      const stillPresent = await apiRequest(driver, `/memories`)
      assert(
        ((stillPresent.body as MemoriesResponse).memories ?? []).some(
          (item) => item.id === sharedEntry.id,
        ),
        'Ghi nhớ phải còn nguyên sau yêu cầu xóa không có quyền.',
      )
    },
  )

  await context.runCase(
    'TC-MEM-005',
    'Từ chối ghi nhớ thiếu tiêu đề hoặc nội dung',
    async () => {
      const response = await apiRequest(driver, '/memories', 'POST', {
        kind: 'NOTE',
        title: '',
        category: null,
        content: '',
        visibility: 'PRIVATE',
      })
      assert(
        response.status === 400,
        `Dữ liệu không hợp lệ phải nhận HTTP 400, nhận ${response.status}.`,
      )
    },
  )

  await context.runCase(
    'TC-MEM-006',
    'Chủ sở hữu sửa và xóa ghi nhớ riêng tư',
    async () => {
      await go(driver, `${context.baseUrl}/memories`)
      const edit = await driver.findElement(
        By.css(`button[aria-label="Sửa ${context.privateMemoryTitle}"]`),
      )
      await edit.click()
      await fill(driver, 'memory-content', 'Nội dung riêng tư đã được cập nhật.')
      await clickButton(driver, 'Lưu thay đổi')
      await waitForBodyText(driver, 'Ghi nhớ đã được cập nhật.')
      const deleteButton = await driver.findElement(
        By.css(`button[aria-label="Xóa ${context.privateMemoryTitle}"]`),
      )
      await deleteButton.click()
      await acceptConfirm(driver)
      await waitForBodyText(driver, 'Đã xóa ghi nhớ.')
      await assertNoText(driver, context.privateMemoryTitle, 'Danh sách sau khi xóa')
    },
  )
}
