import { api } from './api.js'

const MAX_FILE_SIZE = 600 * 1024
const MAX_DIMENSION = 1280

function canvasToJpeg(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('The selected photo could not be compressed.'))
      },
      'image/jpeg',
      0.8,
    )
  })
}

async function compressPhoto(file) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    let width = Math.max(1, Math.round(bitmap.width * scale))
    let height = Math.max(1, Math.round(bitmap.height * scale))

    for (let attempt = 0; attempt < 8; attempt += 1) {
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Photo compression is not available in this browser.')
      context.drawImage(bitmap, 0, 0, width, height)
      const blob = await canvasToJpeg(canvas)
      if (blob.size < MAX_FILE_SIZE) {
        return new File([blob], 'item-photo.jpg', { type: 'image/jpeg' })
      }

      const nextScale = Math.min(0.85, Math.sqrt(MAX_FILE_SIZE / blob.size) * 0.9)
      width = Math.floor(width * nextScale)
      height = Math.floor(height * nextScale)
      if (width < 1 || height < 1) break
    }
  } catch (error) {
    if (error instanceof Error) throw error
    throw new Error('The selected photo could not be compressed.')
  } finally {
    bitmap?.close()
  }

  throw new Error('This photo could not be compressed below 600 KB. Choose a smaller image.')
}

export async function uploadPhoto(file) {
  if (!(file instanceof File)) {
    throw new Error('Choose a photo before uploading.')
  }

  const compressed = await compressPhoto(file)
  const upload = await api('/uploads', {
    method: 'POST',
    body: { contentType: 'image/jpeg' },
    auth: true,
  })

  if (!upload?.url || !upload?.key || !upload?.fields) {
    throw new Error('The upload service returned an incomplete upload request.')
  }

  const formData = new FormData()
  for (const [key, value] of Object.entries(upload.fields)) {
    formData.append(key, value)
  }
  formData.append('file', compressed, compressed.name)

  const response = await fetch(upload.url, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      details || `The photo upload failed (${response.status} ${response.statusText}).`,
    )
  }

  return upload.key
}
