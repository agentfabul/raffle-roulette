import { downloadBlob } from './download.js'

export function exportJSON(data, filename) {
  downloadBlob(JSON.stringify(data, null, 2), filename, 'application/json')
}

export function readJSONFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      try {
        resolve(JSON.parse(r.result))
      } catch {
        reject(new Error('This file is not valid JSON.'))
      }
    }
    r.onerror = () => reject(r.error)
    r.readAsText(file)
  })
}
