export const audioConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
export async function measureNoise() {
  let stream, context
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints })
    context = new AudioContext()
    await context.resume()
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    let total = 0
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 100))
      analyser.getFloatTimeDomainData(samples)
      total += Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length)
    }
    return total / 8 > 0.1
  } finally {
    stream?.getTracks().forEach(track => track.stop())
    context?.close()
  }
}
