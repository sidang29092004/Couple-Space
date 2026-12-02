import { By } from 'selenium-webdriver'
import {
  acceptConfirm,
  apiRequest,
  assert,
  assertNoText,
  clickButton,
  fill,
  go,
  readAlert,
  setSelect,
  waitForBodyText,
  type SuiteContext,
} from '../support.js'

interface AlbumRecord {
  id: string
  name: string
  visibility: 'PRIVATE' | 'SHARED'
}

interface AlbumsResponse {
  albums?: AlbumRecord[]
}

interface PhotoRecord {
  id: string
  caption: string | null
  isFavorite: boolean
}

interface PhotosResponse {
  photos?: PhotoRecord[]
}

export async function runAlbumCases(context: SuiteContext): Promise<void> {
  const { driver, partnerDriver } = context

  await context.runCase(
    'TC-ALB-001',
    'Tạo album riêng tư và ẩn với thành viên kia',
    async () => {
      await go(driver, `${context.baseUrl}/albums`)
      await fill(driver, 'album-name', context.privateAlbumName)
      await fill(driver, 'album-description', 'Album tạo trong lần chạy Selenium.')
      await setSelect(driver, 'album-visibility', 'PRIVATE')
      await clickButton(driver, 'Tạo album')
      await waitForBodyText(driver, 'Đã tạo album riêng tư.')
      await waitForBodyText(driver, context.privateAlbumName)

      const ownerResponse = await apiRequest(driver, '/albums')
      assert(
        ownerResponse.status === 200,
        `Không tải được album: HTTP ${ownerResponse.status}.`,
      )
      const album = ((ownerResponse.body as AlbumsResponse).albums ?? []).find(
        (item) => item.name === context.privateAlbumName,
      )
      assert(album?.visibility === 'PRIVATE', 'Album mới phải mặc định riêng tư.')
      const partnerResponse = await apiRequest(partnerDriver, '/albums')
      assert(
        !((partnerResponse.body as AlbumsResponse).albums ?? []).some(
          (item) => item.id === album.id,
        ),
        'API thành viên kia không được trả album riêng tư.',
      )
    },
  )

  await context.runCase(
    'TC-ALB-002',
    'Từ chối ảnh có định dạng không hỗ trợ',
    async () => {
      const fileInput = await driver.findElement(By.id('photo-file'))
      await fileInput.sendKeys(context.invalidPhotoPath)
      await clickButton(driver, 'Thêm ảnh')
      const message = await readAlert(driver)
      assert(
        message.includes('JPEG, PNG hoặc WebP'),
        `Thông báo loại ảnh sai: ${message}`,
      )
    },
  )

  await context.runCase(
    'TC-ALB-003',
    'Tải ảnh PNG, lưu chú thích và đánh dấu yêu thích',
    async () => {
      await fill(driver, 'photo-caption', context.photoCaption)
      await fill(driver, 'photo-date', '2024-06-15')
      await driver.findElement(By.id('photo-file')).sendKeys(context.photoPath)
      await clickButton(driver, 'Thêm ảnh')
      await waitForBodyText(driver, 'Ảnh đã được thêm vào album.')

      const ownerResponse = await apiRequest(driver, '/albums')
      const album = ((ownerResponse.body as AlbumsResponse).albums ?? []).find(
        (item) => item.name === context.privateAlbumName,
      )
      assert(album, 'Không tìm thấy album để lấy ảnh.')
      const photosResponse = await apiRequest(driver, `/albums/${album.id}/photos`)
      const photo = ((photosResponse.body as PhotosResponse).photos ?? []).find(
        (item) => item.caption === context.photoCaption,
      )
      assert(photo, 'Ảnh hoặc chú thích tải lên không có trong dữ liệu album.')
      const privatePhotoResponse = await apiRequest(
        partnerDriver,
        `/albums/${album.id}/photos/${photo.id}/content`,
      )
      assert(
        privatePhotoResponse.status === 403 || privatePhotoResponse.status === 404,
        `B không được đọc nội dung ảnh riêng tư, nhận HTTP ${privatePhotoResponse.status}.`,
      )

      const favoriteButton = await driver.findElement(
        By.xpath('//button[normalize-space(.)="Đánh dấu"]'),
      )
      await favoriteButton.click()
      await waitForBodyText(driver, 'Đã đánh dấu ảnh yêu thích.')
      const updatedPhotos = await apiRequest(driver, `/albums/${album.id}/photos`)
      assert(
        ((updatedPhotos.body as PhotosResponse).photos ?? []).some(
          (item) => item.id === photo.id && item.isFavorite,
        ),
        'Trạng thái yêu thích phải được lưu.',
      )
    },
  )

  await context.runCase(
    'TC-ALB-004',
    'Chia sẻ album và cho thành viên kia xem ảnh',
    async () => {
      const ownerResponse = await apiRequest(driver, '/albums')
      const album = ((ownerResponse.body as AlbumsResponse).albums ?? []).find(
        (item) => item.name === context.privateAlbumName,
      )
      assert(album, 'Không thấy album cần chuyển sang chia sẻ.')

      await driver.findElement(By.css('button[aria-label="Sửa album"]')).click()
      await setSelect(driver, 'album-visibility', 'SHARED')
      await clickButton(driver, 'Lưu album')
      await waitForBodyText(driver, 'Album đã được cập nhật.')

      const partnerAlbums = await apiRequest(partnerDriver, '/albums')
      assert(
        ((partnerAlbums.body as AlbumsResponse).albums ?? []).some(
          (item) => item.id === album.id,
        ),
        'Album phải xuất hiện trong danh sách thành viên sau khi chia sẻ.',
      )
      const partnerPhotos = await apiRequest(
        partnerDriver,
        `/albums/${album.id}/photos`,
      )
      assert(
        ((partnerPhotos.body as PhotosResponse).photos ?? []).some(
          (item) => item.caption === context.photoCaption,
        ),
        'Ảnh trong album được chia sẻ phải xem được bởi thành viên còn lại.',
      )
      const sharedPhoto = ((partnerPhotos.body as PhotosResponse).photos ?? []).find(
        (item) => item.caption === context.photoCaption,
      )
      assert(sharedPhoto, 'Không tìm thấy ảnh chia sẻ để xác minh nội dung.')
      const content = await apiRequest(
        partnerDriver,
        `/albums/${album.id}/photos/${sharedPhoto.id}/content`,
      )
      assert(
        content.status === 200,
        `Thành viên phải xem được nội dung ảnh chia sẻ, nhận HTTP ${content.status}.`,
      )

      await go(partnerDriver, `${context.baseUrl}/albums`)
      await waitForBodyText(partnerDriver, context.privateAlbumName)
      await assertNoText(
        partnerDriver,
        'Chưa có album. Tạo album đầu tiên',
        'Danh sách album đã chia sẻ',
      )
    },
  )

  await context.runCase('TC-ALB-005', 'Chủ ảnh xóa ảnh đã tải lên', async () => {
    await go(driver, `${context.baseUrl}/albums`)
    const albumButton = await driver.findElement(
      By.xpath(`//button[.//span[normalize-space(.)="${context.privateAlbumName}"]]`),
    )
    await albumButton.click()
    await driver.findElement(By.css('button[aria-label="Xóa ảnh"]')).click()
    await acceptConfirm(driver)
    await waitForBodyText(driver, 'Ảnh đã được xóa.')
    await assertNoText(driver, context.photoCaption, 'Album sau khi xóa ảnh')
  })

  await context.runCase(
    'TC-ALB-006',
    'Chủ sở hữu xóa album và nội dung bên trong',
    async () => {
      await driver.findElement(By.css('button[aria-label="Xóa album"]')).click()
      await acceptConfirm(driver)
      await waitForBodyText(driver, 'Album và ảnh bên trong đã được xóa.')
      await assertNoText(
        driver,
        context.privateAlbumName,
        'Danh sách album sau khi xóa',
      )
    },
  )
}
