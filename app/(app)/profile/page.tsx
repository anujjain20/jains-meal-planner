'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { LogOut, UserPlus, ToggleLeft, ToggleRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { Avatar } from '@/components/ui/Avatar'
import { Skeleton } from '@/components/ui/Skeleton'
import type { User } from '@/lib/types'

export default function ProfilePage() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [saving, setSaving] = useState(false)
  const isAdmin = session?.user?.role === 'admin'

  const fetchUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await fetch('/api/users')
      const data = await res.json()
      setUsers(data.users || [])
    } finally {
      setLoadingUsers(false)
    }
  }

  useEffect(() => {
    if (isAdmin) fetchUsers()
  }, [isAdmin])

  const handleToggleUser = async (userId: string, currentActive: boolean) => {
    await fetch('/api/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: userId, is_active: !currentActive }),
    })
    await fetchUsers()
    toast.success('User updated')
  }

  const handleInvite = async () => {
    if (!inviteEmail) return
    setSaving(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, name: inviteName }),
      })
      if (!res.ok) {
        const data = await res.json()
        toast.error(data.error || 'Failed to invite')
        return
      }
      await fetchUsers()
      setShowInvite(false)
      setInviteEmail('')
      setInviteName('')
      toast.success(`${inviteEmail} invited! 🎉`)
    } finally {
      setSaving(false)
    }
  }

  if (!session) return null

  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-card px-4 pt-12 pb-4 border-b border-gray-100">
        <h1 className="text-xl font-bold text-text-primary">Profile</h1>
      </div>

      <div className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        {/* User Card */}
        <div className="bg-card rounded-2xl border border-gray-100 p-5 flex items-center gap-4">
          <Avatar
            name={session.user.name || ''}
            src={session.user.image}
            size="lg"
            className="w-16 h-16 text-xl"
          />
          <div className="flex-1">
            <h2 className="text-lg font-bold text-text-primary">{session.user.name}</h2>
            <p className="text-sm text-text-secondary">{session.user.email}</p>
            {session.user.role === 'admin' && (
              <span className="inline-block mt-1 text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                Admin
              </span>
            )}
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 text-sm font-medium text-text-secondary hover:bg-gray-50 transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>

        {/* Admin section */}
        {isAdmin && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text-primary">Family Members</h3>
              <button
                onClick={() => setShowInvite(!showInvite)}
                className="flex items-center gap-1.5 text-sm text-primary font-medium"
              >
                <UserPlus size={16} />
                Invite
              </button>
            </div>

            {/* Invite form */}
            {showInvite && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                <input
                  type="email"
                  placeholder="Email address"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
                <input
                  type="text"
                  placeholder="Display name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
                <button
                  onClick={handleInvite}
                  disabled={saving || !inviteEmail}
                  className="w-full bg-primary text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Inviting…' : 'Send Invite'}
                </button>
              </div>
            )}

            {/* Users list */}
            <div className="space-y-2">
              {loadingUsers ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))
              ) : (
                users.map((user) => (
                  <div key={user.id} className="bg-card rounded-xl border border-gray-100 p-3 flex items-center gap-3">
                    <Avatar name={user.name} src={user.avatar_url} size="md" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">{user.name}</p>
                      <p className="text-[11px] text-text-secondary">{user.email}</p>
                    </div>
                    {user.email !== session.user.email && (
                      <button
                        onClick={() => handleToggleUser(user.id, user.is_active)}
                        className={user.is_active ? 'text-success' : 'text-text-secondary'}
                      >
                        {user.is_active ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                      </button>
                    )}
                    {user.role === 'admin' && (
                      <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">admin</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
