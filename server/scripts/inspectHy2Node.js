import { Client } from 'ssh2'

const node = {
  host: process.env.HY2_HOST || '163.192.29.116',
  port: Number(process.env.HY2_PORT || 22),
  username: process.env.HY2_SSH_USER || 'ubuntu',
  password: process.env.HY2_SSH_PASSWORD
}

if (!node.password) {
  console.error('HY2_SSH_PASSWORD is required')
  process.exit(1)
}

const commands = [
  'hostname',
  'ip -o -4 addr show scope global',
  'find /etc -maxdepth 4 \\( -type f -path "*hysteria*" -o -type f -path "*hy2*" \\) 2>/dev/null',
  'find /var/log -maxdepth 4 \\( -type f -name "*access*" -o -type f -name "*hysteria*" -o -type f -name "*hy2*" \\) 2>/dev/null',
  'systemctl cat hysteria-1.service hysteria-2.service hysteria-server.service 2>/dev/null | sed -E "s/(password:).*/\\1 REDACTED/g"',
  'for f in /etc/hysteria/config.yaml /etc/hysteria/config-1.yaml /etc/hysteria/config-2.yaml; do echo "FILE=$f"; sed -n "1,180p" "$f" 2>/dev/null | sed -E "s/(password:).*/\\1 REDACTED/g"; done',
  'journalctl -u hysteria-1 -u hysteria-2 -u hysteria-server --no-pager -n 80 2>/dev/null | sed -E "s/password[^[:space:]]*/password_REDACTED/g"',
  'for f in /var/log/hysteria/access.log /var/log/hysteria.log /var/log/hy2/access.log /var/log/hy2.log; do test -f "$f" && echo "LOG_PATH=$f" && tail -n 20 "$f"; done'
]

function connect() {
  const conn = new Client()
  return new Promise((resolve, reject) => {
    conn.on('ready', () => resolve(conn))
    conn.on('error', reject)
    conn.connect({
      ...node,
      readyTimeout: 10000
    })
  })
}

function exec(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (error, stream) => {
      if (error) {
        reject(error)
        return
      }

      let stdout = ''
      let stderr = ''
      stream.on('data', chunk => {
        stdout += chunk.toString()
      })
      stream.stderr.on('data', chunk => {
        stderr += chunk.toString()
      })
      stream.on('close', code => {
        resolve({
          command,
          code,
          output: (stdout || stderr).trim()
        })
      })
    })
  })
}

let conn

try {
  conn = await connect()
  const results = []

  for (const command of commands) {
    results.push(await exec(conn, command))
  }

  console.log(JSON.stringify({
    host: node.host,
    inspectedAt: new Date().toISOString(),
    results
  }, null, 2))
} catch (error) {
  console.error(JSON.stringify({
    success: false,
    message: error.message
  }, null, 2))
  process.exitCode = 1
} finally {
  if (conn) {
    conn.end()
  }
}
