import 'server-only'
import { cookies } from 'next/headers'
import { getPayloadClient } from './payload'

export function createAppAuth(collection: 'users') {
  return {
    async current() {
      const token = (await cookies()).get('app-session')?.value
      if (!token) return null
      const payload = await getPayloadClient()
      const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
      return user?.collection === collection ? user : null
    },
    async login(username: string, password: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({ collection, overrideAccess: false, data: { username, password } })
      if (!result.token) throw new Error('Invalid credentials.')
      ;(await cookies()).set('app-session', result.token, {
        httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400,
      })
      return result.user
    },
    async logout() { (await cookies()).delete('app-session') },
  }
}
export const appAuth = createAppAuth('users')
