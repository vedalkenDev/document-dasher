window.readPacket = async function readPacket(onProgress = () => {}) {
  if (location.protocol === 'file:') {
    throw new Error('Open the hosted dashboard to scan these forms, or enter the details manually.')
  }

  onProgress('Loading the offline text reader...')
  const { default: Tesseract } = await import('./tesseract.esm.min.js')
  const base = new URL('assets/intake/', document.baseURI).href
  const worker = await Tesseract.createWorker('eng', Tesseract.OEM.LSTM_ONLY, {
    workerPath: base + 'worker.min.js',
    workerBlobURL: false,
    corePath: base + 'tesseract-core-lstm.wasm.js',
    langPath: base,
    cacheMethod: 'none',
  })

  const packet = {}
  async function readPage(file, fields) {
    const page = new Image()
    page.src = base + file
    await page.decode()
    const canvas = document.createElement('canvas')
    // Both sample forms use 54px rows in a 420px layout printed at 3x.
    canvas.width = 234 * 3
    canvas.height = 40 * 3
    const context = canvas.getContext('2d')
    for (const [row, field] of fields.entries()) {
      if (!field) continue
      context.drawImage(page, -161 * 3, -(117 + row * 54) * 3)
      const { data } = await worker.recognize(canvas)
      const value = data.text.trim()
      packet[field] = ['year', 'amount', 'fee'].includes(field) ? value.replace(/\D/g, '') : value
      if (!packet[field]) throw new Error('Could not read ' + field)
    }
  }

  try {
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE })
    onProgress('Reading the funding application...')
    await readPage('application.png', ['name', 'identity', 'area', 'college', 'course', 'year', 'amount'])
    onProgress('Reading the college fee statement...')
    await readPage('fees.png', ['feeName', 'feeId', null, null, null, null, 'fee'])
    return packet
  } finally {
    await worker.terminate()
  }
}
