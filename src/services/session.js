export function readSession() {
  const rawUser = localStorage.getItem('user')
  const token = localStorage.getItem('token')

  if (!rawUser || !token || rawUser === 'undefined' || rawUser === 'null') {
    clearSession()
    return null
  }

  try {
    const user = JSON.parse(rawUser)
    if (!user || typeof user !== 'object' || !user.username) {
      clearSession()
      return null
    }

    return { user, token }
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(user, token) {
  if (!user || !token) {
    clearSession()
    throw new Error('Invalid login response')
  }

  localStorage.setItem('user', JSON.stringify(user))
  localStorage.setItem('token', token)
}

export function clearSession() {
  localStorage.removeItem('user')
  localStorage.removeItem('token')
}
