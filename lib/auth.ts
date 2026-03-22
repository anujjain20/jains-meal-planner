import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { createAdminClient } from '@/lib/supabase'

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      const supabase = createAdminClient()
      const { data, error } = await supabase
        .from('users')
        .select('id, is_active')
        .eq('email', user.email)
        .single()

      if (error || !data || !data.is_active) {
        return false
      }

      await supabase
        .from('users')
        .update({ avatar_url: user.image, updated_at: new Date().toISOString() })
        .eq('email', user.email)

      return true
    },
    async session({ session }) {
      if (session.user?.email) {
        const supabase = createAdminClient()
        const { data } = await supabase
          .from('users')
          .select('id, name, role, avatar_url, is_active')
          .eq('email', session.user.email)
          .single()

        if (data) {
          session.user.id = data.id
          session.user.role = data.role
          session.user.name = data.name
          session.user.image = data.avatar_url || session.user.image
        }
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
}
