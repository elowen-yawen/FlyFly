import readline from 'readline'

const defaultPatterns = [
  /(?:user|username|account|auth)[:=\s]+"?(?<user>[A-Za-z0-9._@-]+)"?.*?(?:bytes|size|sent|traffic)[:=\s]+"?(?<bytes>\d+)"?/i,
  /(?:bytes|size|sent|traffic)[:=\s]+"?(?<bytes>\d+)"?.*?(?:user|username|account|auth)[:=\s]+"?(?<user>[A-Za-z0-9._@-]+)"?/i,
  /(?:user|username|account|auth)\s+(?<user>[A-Za-z0-9._@-]+).*?\b(?<bytes>\d+)\s*(?:bytes|B)\b/i,
  /^\s*(?<user>[A-Za-z][A-Za-z0-9._@-]*)\b.*?\b(?<bytes>\d+)\s*(?:bytes|B)\b/i
]

function toPattern(pattern) {
  if (!pattern) {
    return null
  }

  if (pattern instanceof RegExp) {
    return pattern
  }

  return new RegExp(pattern, 'i')
}

function extractTimestamp(line, fallbackTimestamp) {
  const isoMatch = line.match(/\b(?<date>\d{4}-\d{2}-\d{2})(?:[T\s](?<time>\d{2}:\d{2}:\d{2})(?:\.\d+)?Z?)?/)
  if (isoMatch) {
    const value = isoMatch.groups.time
      ? `${isoMatch.groups.date}T${isoMatch.groups.time}.000Z`
      : `${isoMatch.groups.date}T00:00:00.000Z`
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString()
    }
  }

  const nginxMatch = line.match(/\[(?<day>\d{2})\/(?<month>[A-Za-z]{3})\/(?<year>\d{4}):(?<time>\d{2}:\d{2}:\d{2})/)
  if (nginxMatch) {
    const monthMap = {
      Jan: '01',
      Feb: '02',
      Mar: '03',
      Apr: '04',
      May: '05',
      Jun: '06',
      Jul: '07',
      Aug: '08',
      Sep: '09',
      Oct: '10',
      Nov: '11',
      Dec: '12'
    }
    const month = monthMap[nginxMatch.groups.month]
    if (month) {
      const parsed = new Date(`${nginxMatch.groups.year}-${month}-${nginxMatch.groups.day}T${nginxMatch.groups.time}.000Z`)
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString()
      }
    }
  }

  return fallbackTimestamp || new Date().toISOString()
}

export function parseAccessLogLine(line, options = {}) {
  const customPattern = toPattern(options.lineRegex)
  const patterns = customPattern ? [customPattern, ...defaultPatterns] : defaultPatterns

  for (const pattern of patterns) {
    const match = line.match(pattern)
    if (!match) {
      continue
    }

    const user = match.groups?.user || match[1]
    const bytes = Number(match.groups?.bytes || match[2])

    if (user && Number.isFinite(bytes)) {
      return {
        user,
        bytes,
        timestamp: extractTimestamp(line, options.fallbackTimestamp)
      }
    }
  }

  return null
}

export async function analyzeAccessLogStream(stream, options = {}) {
  const customPattern = toPattern(options.lineRegex)
  const stats = new Map()
  const summary = {
    totalLines: 0,
    matchedLines: 0,
    skippedLines: 0,
    totalBytes: 0
  }

  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity
  })

  for await (const line of rl) {
    summary.totalLines += 1

    const usage = parseAccessLogLine(line, {
      lineRegex: customPattern,
      fallbackTimestamp: options.fallbackTimestamp
    })
    if (!usage) {
      summary.skippedLines += 1
      continue
    }

    summary.matchedLines += 1
    summary.totalBytes += usage.bytes

    const current = stats.get(usage.user) || {
      username: usage.user,
      bytes: 0,
      records: 0
    }

    current.bytes += usage.bytes
    current.records += 1
    stats.set(usage.user, current)
  }

  return {
    summary,
    users: [...stats.values()].sort((a, b) => b.bytes - a.bytes)
  }
}

export async function analyzeAccessLogText(text, options = {}) {
  const { Readable } = await import('stream')
  return analyzeAccessLogStream(Readable.from([String(text || '')]), options)
}
