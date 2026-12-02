import {
  Album,
  Check,
  Heart,
  Images,
  LockKeyhole,
  Pencil,
  RefreshCw,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CoupleRequiredState } from '../../components/common/CoupleRequiredState'
import { AppShell } from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/use-auth'
import { apiClient, apiErrorMessage } from '../../services/api-client'
import type {
  AlbumSummary,
  ContentVisibility,
  PhotoSummary,
} from '../../types/shared-space'
import { createRequestKey } from '../../utils/request-key'

const fieldClass =
  'mt-2 min-h-12 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 text-base outline-none transition focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]'

async function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Không đọc được tệp ảnh.'))
        return
      }
      const base64 = reader.result.split(',')[1]
      if (!base64) {
        reject(new Error('Tệp ảnh không hợp lệ.'))
        return
      }
      resolve(base64)
    }
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'))
    reader.readAsDataURL(file)
  })
}

export function AlbumsPage() {
  const { user } = useAuth()
  const [albums, setAlbums] = useState<AlbumSummary[]>([])
  const [photos, setPhotos] = useState<PhotoSummary[]>([])
  const [selectedAlbumId, setSelectedAlbumId] = useState('')
  const [isLoadingAlbums, setIsLoadingAlbums] = useState(true)
  const [hasCouple, setHasCouple] = useState<boolean | null>(null)
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isSavingAlbum, setIsSavingAlbum] = useState(false)
  const [photoBusyId, setPhotoBusyId] = useState('')
  const [albumName, setAlbumName] = useState('')
  const [albumDescription, setAlbumDescription] = useState('')
  const [albumVisibility, setAlbumVisibility] =
    useState<ContentVisibility>('PRIVATE')
  const [editingAlbum, setEditingAlbum] = useState(false)
  const [albumIdempotencyKey, setAlbumIdempotencyKey] =
    useState(createRequestKey)
  const [photoIdempotencyKey, setPhotoIdempotencyKey] =
    useState(createRequestKey)
  const [photoCaption, setPhotoCaption] = useState('')
  const [photoTakenAt, setPhotoTakenAt] = useState('')
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selectedAlbum =
    albums.find((item) => item.id === selectedAlbumId) ?? null

  async function loadAlbums() {
    setError('')
    setIsLoadingAlbums(true)
    try {
      const { data: coupleData } = await apiClient.get<{
        couple: { id: string } | null
      }>('/couples/me')
      if (!coupleData.couple) {
        setHasCouple(false)
        setAlbums([])
        setPhotos([])
        return
      }
      setHasCouple(true)
      const { data } = await apiClient.get<{ albums: AlbumSummary[] }>(
        '/albums',
      )
      setAlbums(data.albums)
    } catch (loadError) {
      setError(
        apiErrorMessage(loadError, 'Không tải được album. Vui lòng thử lại.'),
      )
    } finally {
      setIsLoadingAlbums(false)
    }
  }

  async function loadPhotos(albumId: string) {
    setError('')
    setIsLoadingPhotos(true)
    try {
      const { data } = await apiClient.get<{ photos: PhotoSummary[] }>(
        `/albums/${albumId}/photos`,
      )
      setPhotos(data.photos)
      setCaptionDrafts(
        Object.fromEntries(
          data.photos.map((photo) => [photo.id, photo.caption ?? '']),
        ),
      )
    } catch (loadError) {
      setError(apiErrorMessage(loadError, 'Không tải được ảnh trong album.'))
    } finally {
      setIsLoadingPhotos(false)
    }
  }

  useEffect(() => {
    let mounted = true
    apiClient
      .get<{ couple: { id: string } | null }>('/couples/me')
      .then(async ({ data: coupleData }) => {
        if (!mounted) return
        if (!coupleData.couple) {
          setHasCouple(false)
          setAlbums([])
          setPhotos([])
          return
        }
        setHasCouple(true)
        const { data } = await apiClient.get<{ albums: AlbumSummary[] }>(
          '/albums',
        )
        if (!mounted) return
        setAlbums(data.albums)
        const firstAlbum = data.albums[0]
        if (!firstAlbum) return
        setSelectedAlbumId(firstAlbum.id)
        setIsLoadingPhotos(true)
        try {
          const { data: photoData } = await apiClient.get<{
            photos: PhotoSummary[]
          }>(`/albums/${firstAlbum.id}/photos`)
          if (!mounted) return
          setPhotos(photoData.photos)
          setCaptionDrafts(
            Object.fromEntries(
              photoData.photos.map((photo) => [photo.id, photo.caption ?? '']),
            ),
          )
        } finally {
          if (mounted) setIsLoadingPhotos(false)
        }
      })
      .catch((loadError: unknown) => {
        if (mounted)
          setError(apiErrorMessage(loadError, 'Không tải được album.'))
      })
      .finally(() => {
        if (mounted) setIsLoadingAlbums(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  function resetAlbumForm() {
    setEditingAlbum(false)
    setAlbumName('')
    setAlbumDescription('')
    setAlbumVisibility('PRIVATE')
  }

  function beginAlbumEdit(album: AlbumSummary) {
    setEditingAlbum(true)
    setAlbumName(album.name)
    setAlbumDescription(album.description ?? '')
    setAlbumVisibility(album.visibility)
    setError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleAlbumSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSavingAlbum(true)
    try {
      let createdAlbumId = ''
      if (editingAlbum && selectedAlbum) {
        await apiClient.patch(`/albums/${selectedAlbum.id}`, {
          name: albumName,
          description: albumDescription || null,
          visibility: albumVisibility,
        })
        setNotice('Album đã được cập nhật.')
      } else {
        const { data } = await apiClient.post<{ album: AlbumSummary }>(
          '/albums',
          {
            name: albumName,
            description: albumDescription || null,
            visibility: albumVisibility,
          },
          { headers: { 'Idempotency-Key': albumIdempotencyKey } },
        )
        setAlbumIdempotencyKey(createRequestKey())
        setSelectedAlbumId(data.album.id)
        createdAlbumId = data.album.id
        setNotice('Đã tạo album riêng tư.')
      }
      resetAlbumForm()
      await loadAlbums()
      if (createdAlbumId) await loadPhotos(createdAlbumId)
    } catch (saveError) {
      setError(
        apiErrorMessage(saveError, 'Chưa lưu được album. Vui lòng thử lại.'),
      )
    } finally {
      setIsSavingAlbum(false)
    }
  }

  async function handleDeleteAlbum(album: AlbumSummary) {
    if (
      !window.confirm(
        `Xóa album “${album.name}” và toàn bộ ảnh bên trong? Thao tác này không thể hoàn tác.`,
      )
    )
      return
    setError('')
    setNotice('')
    try {
      await apiClient.delete(`/albums/${album.id}`)
      const remaining = albums.filter((item) => item.id !== album.id)
      setAlbums(remaining)
      if (selectedAlbumId === album.id) {
        setPhotos([])
        const nextAlbum = remaining[0]
        setSelectedAlbumId(nextAlbum?.id ?? '')
        if (nextAlbum) await loadPhotos(nextAlbum.id)
      }
      setNotice('Album và ảnh bên trong đã được xóa.')
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được album.'))
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const input = form.elements.namedItem('photo-file')
    const file =
      input instanceof HTMLInputElement ? input.files?.[0] : undefined
    if (!file || !selectedAlbum) {
      setError('Hãy chọn một ảnh để tải lên.')
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh cần có dung lượng tối đa 5 MB.')
      return
    }
    setError('')
    setNotice('')
    setIsUploading(true)
    try {
      const contentBase64 = await readFileAsBase64(file)
      await apiClient.post(
        `/albums/${selectedAlbum.id}/photos`,
        {
          filename: file.name,
          mimeType: file.type,
          contentBase64,
          caption: photoCaption || null,
          takenAt: photoTakenAt || null,
        },
        { headers: { 'Idempotency-Key': photoIdempotencyKey } },
      )
      setPhotoIdempotencyKey(createRequestKey())
      setPhotoCaption('')
      setPhotoTakenAt('')
      form.reset()
      setNotice('Ảnh đã được thêm vào album.')
      await Promise.all([loadPhotos(selectedAlbum.id), loadAlbums()])
    } catch (uploadError) {
      setError(
        uploadError instanceof Error && !('response' in uploadError)
          ? uploadError.message
          : apiErrorMessage(
              uploadError,
              'Chưa tải được ảnh. Vui lòng thử lại.',
            ),
      )
    } finally {
      setIsUploading(false)
    }
  }

  async function updatePhoto(
    photo: PhotoSummary,
    patch: { caption?: string | null; isFavorite?: boolean },
  ) {
    setPhotoBusyId(photo.id)
    setError('')
    try {
      const { data } = await apiClient.patch<{ photo: PhotoSummary }>(
        `/albums/${photo.albumId}/photos/${photo.id}`,
        patch,
      )
      setPhotos((items) =>
        items.map((item) => (item.id === photo.id ? data.photo : item)),
      )
      setCaptionDrafts((items) => ({
        ...items,
        [photo.id]: data.photo.caption ?? '',
      }))
      setNotice(
        patch.isFavorite === undefined
          ? 'Chú thích ảnh đã được lưu.'
          : data.photo.isFavorite
            ? 'Đã đánh dấu ảnh yêu thích.'
            : 'Đã bỏ đánh dấu yêu thích.',
      )
      await loadAlbums()
    } catch (updateError) {
      setError(apiErrorMessage(updateError, 'Chưa cập nhật được ảnh.'))
    } finally {
      setPhotoBusyId('')
    }
  }

  async function handleDeletePhoto(photo: PhotoSummary) {
    if (
      !window.confirm(
        'Xóa ảnh này khỏi album? Thao tác này không thể hoàn tác.',
      )
    )
      return
    setPhotoBusyId(photo.id)
    setError('')
    try {
      await apiClient.delete(`/albums/${photo.albumId}/photos/${photo.id}`)
      setPhotos((items) => items.filter((item) => item.id !== photo.id))
      setNotice('Ảnh đã được xóa.')
      await loadAlbums()
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, 'Chưa xóa được ảnh.'))
    } finally {
      setPhotoBusyId('')
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file && file.size > 5 * 1024 * 1024)
      setError('Ảnh cần có dung lượng tối đa 5 MB.')
    else setError('')
  }

  return (
    <AppShell>
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-medium text-[#a54763]">
          Kỷ niệm của chúng mình
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Album ảnh & nhật ký
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#806e70] sm:text-base">
          Tạo album theo dịp, lưu ảnh và đánh dấu tấm hình muốn xem lại. Album
          được giữ riêng tư cho đến khi bạn chọn chia sẻ.
        </p>
      </div>

      {(error || notice) && (
        <p
          aria-live="polite"
          className={`mb-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${error ? 'bg-[#fff2f0] text-[#943f44]' : 'bg-[#f2faf2] text-[#3e704b]'}`}
          role={error ? 'alert' : 'status'}
        >
          {error ? (
            <X aria-hidden="true" size={16} />
          ) : (
            <Check aria-hidden="true" size={16} />
          )}
          {error || notice}
        </p>
      )}

      {isLoadingAlbums ? (
        <div className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-8 text-sm text-[#806e70]">
          <span className="inline-flex items-center gap-3">
            <RefreshCw aria-hidden="true" className="animate-spin" size={16} />
            Đang tải album…
          </span>
        </div>
      ) : hasCouple === false ? (
        <CoupleRequiredState feature="Album ảnh" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,0.75fr)_minmax(0,1.25fr)]">
          <div className="space-y-5">
            <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 shadow-[0_22px_65px_-50px_rgba(94,53,64,0.4)] sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-[#f8e8e7] text-[#a54763]">
                  <Album aria-hidden="true" size={18} />
                </span>
                <h2 className="font-semibold">
                  {editingAlbum ? 'Sửa album' : 'Tạo album'}
                </h2>
              </div>
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => void handleAlbumSubmit(event)}
              >
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="album-name"
                >
                  Tên album
                  <input
                    className={fieldClass}
                    id="album-name"
                    maxLength={100}
                    onChange={(event) => setAlbumName(event.target.value)}
                    required
                    value={albumName}
                  />
                </label>
                <label
                  className="block text-sm font-medium text-[#57444a]"
                  htmlFor="album-description"
                >
                  Mô tả{' '}
                  <span className="font-normal text-[#9d898d]">
                    (không bắt buộc)
                  </span>
                  <textarea
                    className="mt-2 min-h-20 w-full rounded-xl border border-[#eadbd8] bg-[#fffdfc] px-4 py-3 text-base leading-6 outline-none focus:border-[#b45570] focus:ring-4 focus:ring-[#f6e7e8]"
                    id="album-description"
                    maxLength={1000}
                    onChange={(event) =>
                      setAlbumDescription(event.target.value)
                    }
                    value={albumDescription}
                  />
                </label>
                {(!editingAlbum ||
                  selectedAlbum?.createdBy.id === user?.id) && (
                  <label
                    className="block text-sm font-medium text-[#57444a]"
                    htmlFor="album-visibility"
                  >
                    Quyền xem
                    <select
                      className={fieldClass}
                      id="album-visibility"
                      onChange={(event) =>
                        setAlbumVisibility(
                          event.target.value as ContentVisibility,
                        )
                      }
                      value={albumVisibility}
                    >
                      <option value="PRIVATE">Riêng tư — chỉ mình tôi</option>
                      <option value="SHARED">Chia sẻ với người ấy</option>
                    </select>
                  </label>
                )}
                {editingAlbum && selectedAlbum?.createdBy.id !== user?.id && (
                  <p className="rounded-xl bg-[#f8f5f2] px-4 py-3 text-sm text-[#806e70]">
                    Chỉ người tạo album có thể đổi quyền riêng tư.
                  </p>
                )}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#a54763] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#8e3d56] disabled:opacity-60"
                    disabled={isSavingAlbum}
                    type="submit"
                  >
                    {isSavingAlbum
                      ? 'Đang lưu…'
                      : editingAlbum
                        ? 'Lưu album'
                        : 'Tạo album'}
                  </button>
                  {editingAlbum && (
                    <button
                      className="min-h-11 rounded-xl border border-[#eadbd8] px-4 py-2.5 text-sm font-medium text-[#806e70]"
                      onClick={resetAlbumForm}
                      type="button"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="rounded-[1.5rem] border border-[#f0e5e0] bg-white p-5 sm:p-6">
              <h2 className="mb-4 font-semibold">Album của bạn</h2>
              {albums.length === 0 ? (
                <div className="rounded-xl bg-[#fffaf7] px-4 py-6 text-center">
                  <Images
                    aria-hidden="true"
                    className="mx-auto text-[#c58a99]"
                    size={23}
                  />
                  <p className="mt-3 text-sm text-[#806e70]">
                    Chưa có album. Tạo album đầu tiên ở phía trên.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {albums.map((item) => (
                    <button
                      aria-pressed={selectedAlbumId === item.id}
                      className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${selectedAlbumId === item.id ? 'border-[#d9aeb8] bg-[#fff4f2]' : 'border-transparent hover:bg-[#fffaf7]'}`}
                      key={item.id}
                      onClick={() => {
                        setSelectedAlbumId(item.id)
                        resetAlbumForm()
                        void loadPhotos(item.id)
                      }}
                      type="button"
                    >
                      {item.coverPhoto ? (
                        <img
                          alt=""
                          className="size-12 shrink-0 rounded-xl object-cover"
                          src={item.coverPhoto.imageUrl}
                        />
                      ) : (
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#f8e8e7] text-[#a54763]">
                          <Images aria-hidden="true" size={18} />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#57444a]">
                          {item.name}
                        </span>
                        <span className="mt-1 flex items-center gap-2 text-xs text-[#907c80]">
                          {item.photoCount} ảnh ·{' '}
                          {item.visibility === 'SHARED' ? (
                            <>
                              <Share2 aria-hidden="true" size={12} />
                              Đã chia sẻ
                            </>
                          ) : (
                            <>
                              <LockKeyhole aria-hidden="true" size={12} />
                              Riêng tư
                            </>
                          )}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="min-w-0 rounded-[1.75rem] border border-[#f0e5e0] bg-white p-5 sm:p-7">
            {!selectedAlbum ? (
              <div className="px-4 py-12 text-center">
                <Images
                  aria-hidden="true"
                  className="mx-auto text-[#c58a99]"
                  size={27}
                />
                <h2 className="mt-4 font-semibold">Bắt đầu lưu ảnh</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#806e70]">
                  Tạo album ở bên cạnh. Tệp ảnh sẽ được lưu trong không gian
                  riêng và cần đăng nhập mới xem được.
                </p>
                <p className="mt-4">
                  <Link
                    className="text-sm font-medium text-[#8e3d56] underline"
                    to="/memories"
                  >
                    Mở ghi nhớ & nhật ký
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f8e8e7] px-3 py-1 text-xs font-medium text-[#9b405d]">
                        {selectedAlbum.photoCount} ảnh
                      </span>
                      {selectedAlbum.visibility === 'SHARED' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#4f7a57]">
                          <Share2 aria-hidden="true" size={12} />
                          Đã chia sẻ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-[#806e70]">
                          <LockKeyhole aria-hidden="true" size={12} />
                          Riêng tư
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 break-words text-xl font-semibold">
                      {selectedAlbum.name}
                    </h2>
                    {selectedAlbum.description && (
                      <p className="mt-1 text-sm leading-6 text-[#806e70]">
                        {selectedAlbum.description}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {selectedAlbum.createdBy.id === user?.id && (
                      <>
                        <button
                          aria-label="Sửa album"
                          className="flex size-10 items-center justify-center rounded-full text-[#8e3d56] hover:bg-[#fff0ed]"
                          onClick={() => beginAlbumEdit(selectedAlbum)}
                          type="button"
                        >
                          <Pencil aria-hidden="true" size={16} />
                        </button>
                        <button
                          aria-label="Xóa album"
                          className="flex size-10 items-center justify-center rounded-full text-[#9c6267] hover:bg-[#fff2f0]"
                          onClick={() => void handleDeleteAlbum(selectedAlbum)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <form
                  className="mt-6 grid gap-3 rounded-2xl bg-[#fffaf7] p-4 sm:grid-cols-2"
                  onSubmit={(event) => void handleUpload(event)}
                >
                  <label
                    className="block min-w-0 text-sm font-medium text-[#57444a] sm:col-span-2"
                    htmlFor="photo-file"
                  >
                    Chọn ảnh{' '}
                    <span className="font-normal text-[#9d898d]">
                      (JPEG, PNG hoặc WebP, tối đa 5 MB)
                    </span>
                    <input
                      accept="image/jpeg,image/png,image/webp"
                      className="mt-2 block min-h-12 w-full max-w-full overflow-hidden rounded-xl border border-[#eadbd8] bg-white px-3 py-2 text-sm file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-[#f8e8e7] file:px-3 file:font-medium file:text-[#8e3d56]"
                      id="photo-file"
                      name="photo-file"
                      onChange={handleFileChange}
                      required
                      type="file"
                    />
                  </label>
                  <label
                    className="block min-w-0 text-sm font-medium text-[#57444a]"
                    htmlFor="photo-caption"
                  >
                    Chú thích{' '}
                    <span className="font-normal text-[#9d898d]">
                      (không bắt buộc)
                    </span>
                    <input
                      className={fieldClass}
                      id="photo-caption"
                      maxLength={500}
                      onChange={(event) => setPhotoCaption(event.target.value)}
                      value={photoCaption}
                    />
                  </label>
                  <label
                    className="block min-w-0 text-sm font-medium text-[#57444a]"
                    htmlFor="photo-date"
                  >
                    Ngày chụp{' '}
                    <span className="font-normal text-[#9d898d]">
                      (không bắt buộc)
                    </span>
                    <input
                      className={fieldClass}
                      id="photo-date"
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(event) => setPhotoTakenAt(event.target.value)}
                      type="date"
                      value={photoTakenAt}
                    />
                  </label>
                  <button
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a54763] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#8e3d56] disabled:opacity-60 sm:col-span-2 sm:justify-self-end"
                    disabled={isUploading}
                    type="submit"
                  >
                    {isUploading ? (
                      <>
                        <RefreshCw
                          aria-hidden="true"
                          className="animate-spin"
                          size={16}
                        />
                        Đang tải ảnh…
                      </>
                    ) : (
                      <>
                        <Upload aria-hidden="true" size={16} />
                        Thêm ảnh
                      </>
                    )}
                  </button>
                </form>

                {isLoadingPhotos ? (
                  <div className="py-12 text-center text-sm text-[#806e70]">
                    <RefreshCw
                      aria-hidden="true"
                      className="mx-auto mb-3 animate-spin"
                      size={18}
                    />
                    Đang tải ảnh…
                  </div>
                ) : photos.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-[#e7d6d3] px-5 py-12 text-center">
                    <Images
                      aria-hidden="true"
                      className="mx-auto text-[#c58a99]"
                      size={25}
                    />
                    <p className="mt-3 text-sm text-[#806e70]">
                      Album chưa có ảnh. Thêm tấm đầu tiên để bắt đầu kể chuyện.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {photos.map((photo) => (
                      <article
                        className="overflow-hidden rounded-2xl border border-[#f0e5e0] bg-white"
                        key={photo.id}
                      >
                        <div className="relative aspect-[4/3] bg-[#f8f1ed]">
                          <img
                            alt={
                              photo.caption ||
                              `Ảnh trong album ${selectedAlbum.name}`
                            }
                            className="size-full object-cover"
                            loading="lazy"
                            src={photo.imageUrl}
                          />
                          {photo.isFavorite && (
                            <span className="absolute left-3 top-3 flex size-8 items-center justify-center rounded-full bg-white/90 text-[#a54763]">
                              <Heart
                                aria-hidden="true"
                                fill="currentColor"
                                size={16}
                              />
                            </span>
                          )}
                        </div>
                        <div className="space-y-3 p-3">
                          <label
                            className="sr-only"
                            htmlFor={`caption-${photo.id}`}
                          >
                            Chú thích ảnh
                          </label>
                          <textarea
                            className="min-h-16 w-full resize-y rounded-xl border border-[#eadbd8] px-3 py-2 text-sm leading-5 outline-none focus:border-[#b45570]"
                            id={`caption-${photo.id}`}
                            maxLength={500}
                            onChange={(event) =>
                              setCaptionDrafts((items) => ({
                                ...items,
                                [photo.id]: event.target.value,
                              }))
                            }
                            placeholder="Thêm câu chuyện cho tấm ảnh này"
                            value={captionDrafts[photo.id] ?? ''}
                          />
                          <div className="flex items-center justify-between gap-2 text-xs text-[#907c80]">
                            {photo.takenAt
                              ? new Date(
                                  `${photo.takenAt}T12:00:00`,
                                ).toLocaleDateString('vi-VN')
                              : 'Chưa ghi ngày chụp'}
                            <span>
                              {(photo.byteSize / 1024 / 1024).toFixed(1)} MB
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              aria-pressed={photo.isFavorite}
                              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium ${photo.isFavorite ? 'bg-[#f8e8e7] text-[#a54763]' : 'bg-[#f7f4f1] text-[#806e70]'}`}
                              disabled={photoBusyId === photo.id}
                              onClick={() =>
                                void updatePhoto(photo, {
                                  isFavorite: !photo.isFavorite,
                                })
                              }
                              type="button"
                            >
                              <Heart
                                aria-hidden="true"
                                fill={
                                  photo.isFavorite ? 'currentColor' : 'none'
                                }
                                size={14}
                              />
                              {photo.isFavorite ? 'Yêu thích' : 'Đánh dấu'}
                            </button>
                            <button
                              className="min-h-9 shrink-0 whitespace-nowrap rounded-full bg-[#fff4f1] px-3 text-xs font-medium text-[#8e3d56] disabled:opacity-50"
                              disabled={
                                photoBusyId === photo.id ||
                                (captionDrafts[photo.id] ?? '') ===
                                  (photo.caption ?? '')
                              }
                              onClick={() =>
                                void updatePhoto(photo, {
                                  caption: captionDrafts[photo.id] || null,
                                })
                              }
                              type="button"
                            >
                              Lưu chú thích
                            </button>
                            {photo.uploadedById === user?.id && (
                              <button
                                aria-label="Xóa ảnh"
                                className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full text-[#9c6267] hover:bg-[#fff2f0]"
                                disabled={photoBusyId === photo.id}
                                onClick={() => void handleDeletePhoto(photo)}
                                type="button"
                              >
                                <Trash2 aria-hidden="true" size={15} />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </AppShell>
  )
}
