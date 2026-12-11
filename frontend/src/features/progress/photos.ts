import { ApiError, apiFetch } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import type { components } from '@/lib/api-types'

export type Photo = components['schemas']['PhotoResponse']

// D26: JPEG, PNG or WebP, 5 MB, 5 photos per document.
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp'
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_PHOTOS = 5
const MAX_SIDE = 2000

export type PhotoMessage = 'type' | 'size' | 'failed' | 'guest'

export function checkPhoto(file: { type: string; size: number }): 'type' | 'size' | null {
  if (!PHOTO_TYPES.split(',').includes(file.type)) return 'type'
  if (file.size > MAX_PHOTO_BYTES) return 'size'
  return null
}

export function fitLongSide(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

// Re-encodes as JPEG 0.85, at most 2000 px on the long side. Falls back to the original file.
export async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const { width, height } = fitLongSide(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(url)
  }
}

// What the row says for a failed upload. A 400 on a 6th photo needs no message: the refresh shows the limit line.
export function uploadMessage(err: unknown): PhotoMessage | null {
  if (!(err instanceof ApiError)) return 'failed'
  if (err.status === 403) return 'guest'
  if (err.status !== 400) return 'failed'
  if (/photos per document/.test(err.body)) return null
  return /5 MB/.test(err.body) ? 'size' : 'type'
}

// fetch can't report upload progress, so this one call uses XMLHttpRequest.
export async function uploadPhoto(requirementId: string, photo: Blob, onProgress: (percent: number) => void): Promise<Photo> {
  const { data: { session } } = await supabase.auth.getSession()
  const form = new FormData()
  form.append('file', photo, 'photo')
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${import.meta.env.VITE_API_URL}/api/roadmap/documents/${requirementId}/photos`)
    if (session) xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
    xhr.timeout = 60_000
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)) }
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new ApiError(xhr.status, xhr.responseText))
      try { resolve(JSON.parse(xhr.responseText) as Photo) } catch (err) { reject(err) }
    }
    xhr.onerror = xhr.ontimeout = () => reject(new Error('Network error'))
    xhr.send(form)
  })
}

export function deletePhoto(id: string) {
  return apiFetch<void>(`/api/roadmap/documents/photos/${id}`, { method: 'DELETE' })
}
