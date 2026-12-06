import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

// Signed-in user's email plus their profiles row (name, role)
export default function useProfile() {
  const [state, setState] = useState({ email: '', full_name: '', role: '', loading: true })

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .single()
      if (!cancelled) setState({ email: user.email, full_name: data?.full_name || '', role: data?.role || '', loading: false })
    }
    load()
    return () => { cancelled = true }
  }, [])

  return state
}
