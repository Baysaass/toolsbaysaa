/** Hands the finished picture to the user without ever navigating away from the page. */
export async function saveImage(blob: Blob, name: string) {
  const file = new File([blob], name, { type: 'image/png' })
  // On phones the share sheet saves straight to Photos; download links there may reload the page.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return // the user closed the sheet
    }
  }
  // A blob link stays small however large the picture is, unlike a data: URL.
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
