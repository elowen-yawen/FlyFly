import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { writeAudit } from '../utils/auditLogger.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const nodesPath = process.env.NODE_CONFIG_PATH || path.join(__dirname, '../data/real_nodes.local.json')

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
