import { query } from '../db/database.js'

export async function getSyncState(nodeId, stateKey) {
  const result = await query(
    'SELECT state_value FROM sync_state WHERE node_id = $1 AND state_key = $2',
    [nodeId, stateKey]
  )
  return result.rows[0]?.state_value
}

export async function setSyncState(nodeId, stateKey, stateValue) {
  await query(
    `INSERT INTO sync_state (node_id, state_key, state_value, updated_at)
     VALUES ($1, $2, $3::jsonb, NOW())
     ON CONFLICT (node_id, state_key) DO UPDATE SET
       state_value = EXCLUDED.state_value,
       updated_at = NOW()`,
    [nodeId, stateKey, JSON.stringify(stateValue)]
  )
}
