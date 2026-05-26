import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { writeAudit } from '../utils/auditLogger.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const nodesPath = path.join(__dirname, '../data/real_nodes.json')

export function loadRemoteNodes() {
  try {
    if (!fs.existsSync(nodesPath)) {
      return []
    }

    const parsed = JSON.parse(fs.readFileSync(nodesPath, 'utf8'))
    return Array.isArray(parsed.nodes) ? parsed.nodes : []
  } catch (error) {
    writeAudit('load_remote_nodes_failed', { error: error.message })
    return []
  }
}

export { nodesPath }
