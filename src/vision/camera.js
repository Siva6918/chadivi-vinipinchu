export async function openCamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 } }, audio: false })
  video.srcObject = stream
  await video.play()
  return () => stream.getTracks().forEach(track => track.stop())
}
export function capture(video) {
  if (!video.videoWidth) throw new Error('Camera not ready')
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight))
  canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale)
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas
}
export function steadyFrame(video, onSteady) {
  let last, count = 0
  const canvas = document.createElement('canvas')
  canvas.width = 32; canvas.height = 32
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const timer = setInterval(() => {
    if (!video.videoWidth) return
    ctx.drawImage(video, 0, 0, 32, 32)
    const pixels = ctx.getImageData(0, 0, 32, 32).data
    if (last) {
      let delta = 0, light = 0
      for (let i = 0; i < pixels.length; i += 4) { delta += Math.abs(pixels[i] - last[i]); light += pixels[i] }
      count = delta / 1024 < 4 && light / 1024 > 45 ? count + 1 : 0
      if (count >= 7) { clearInterval(timer); onSteady() }
    }
    last = pixels.slice()
  }, 450)
  return () => clearInterval(timer)
}
