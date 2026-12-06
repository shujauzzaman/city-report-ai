import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { State, City } from 'country-state-city'
import { User, Phone, MapPin, Building2, Mail, Camera, CheckCircle, Save, Hash } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { Skeleton } from '../../components/ui/Skeleton'

// Label above a form field
function FieldLabel({ icon: Icon, children, optional, required }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-gray-700 mb-1.5">
      <Icon size={12} className="text-brand" />
      {children}
      {required && <span className="text-danger">*</span>}
      {optional && <span className="text-gray-400 font-normal">(optional)</span>}
    </span>
  )
}

const calculateCompletion = (profile) => {
  const fields = [
    { key: 'full_name', required: true },
    { key: 'phone', required: true },
    { key: 'city', required: true },
    { key: 'province', required: true },
    { key: 'district', required: true },
    { key: 'address', required: false },
    { key: 'postal_code', required: false },
    { key: 'avatar_url', required: false },
  ]
  const filled = fields.filter(f => profile[f.key] && profile[f.key].toString().trim() !== '').length
  return Math.round((filled / fields.length) * 100)
}

export default function ProfilePage({ backPath }) {
  const navigate = useNavigate()
  const fileRef = useRef()

  const [profile, setProfile] = useState({
    full_name: '',
    phone: '',
    city: '',
    province: '',
    district: '',
    address: '',
    postal_code: '',
    avatar_url: '',
  })
  const [email, setEmail] = useState('')
  const [provinceCode, setProvinceCode] = useState('')
  const [completion, setCompletion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)

  const provinces = State.getStatesOfCountry('PK')
  const cities = City.getCitiesOfState('PK', provinceCode)

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setEmail(user.email)

      const { data } = await supabase
        .from('profiles')
        .select('full_name, phone, city, province, district, address, postal_code, avatar_url, profile_completion')
        .eq('id', user.id)
        .single()

      if (data) {
        setProfile({
          full_name: data.full_name || '',
          phone: data.phone || '',
          city: data.city || '',
          province: data.province || '',
          district: data.district || '',
          address: data.address || '',
          postal_code: data.postal_code || '',
          avatar_url: data.avatar_url || '',
        })
        setAvatarPreview(data.avatar_url || null)
        setCompletion(data.profile_completion || 0)

        // Set province code from saved province name
        if (data.province) {
          const found = provinces.find(p => p.name === data.province)
          if (found) setProvinceCode(found.isoCode)
        }
      }

      setLoading(false)
    }

    fetchProfile()
  }, [])

  useEffect(() => {
    setCompletion(calculateCompletion(profile))
  }, [profile])

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    if (!profile.full_name.trim()) { setError('Full name is required.'); return }
    if (!profile.phone.trim()) { setError('Phone number is required.'); return }
    if (!profile.city.trim()) { setError('City is required.'); return }
    if (!profile.province.trim()) { setError('Province is required.'); return }
    if (!profile.district.trim()) { setError('District is required.'); return }

    setError('')
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()

    let avatarUrl = profile.avatar_url

    if (avatarFile) {
      const fileExt = avatarFile.name.split('.').pop()
      const fileName = `avatars/${user.id}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('complaint-images')
        .upload(fileName, avatarFile, { upsert: true })

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from('complaint-images')
          .getPublicUrl(fileName)
        avatarUrl = publicUrl
      }
    }

    const newCompletion = calculateCompletion({ ...profile, avatar_url: avatarUrl })

    const { error: saveError } = await supabase
      .from('profiles')
      .update({
        ...profile,
        avatar_url: avatarUrl,
        profile_completion: newCompletion,
      })
      .eq('id', user.id)

    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    setProfile(prev => ({ ...prev, avatar_url: avatarUrl }))
    setCompletion(newCompletion)
    setSuccess(true)
    setTimeout(() => {
      setSuccess(false)
      navigate(backPath)
    }, 1500)
  }

  const completionColor = completion < 40
    ? 'bg-danger'
    : completion < 80
    ? 'bg-warning'
    : 'bg-success'

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-4 w-64 mb-8" />
        <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your personal information" />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[18rem_minmax(0,1fr)] items-start">

        {/* Identity card: avatar + completion */}
        <aside className="card overflow-hidden lg:sticky lg:top-6">
          <div className="relative h-20 bg-brand-dark">
            <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
          </div>
          <div className="px-5 pb-5 -mt-10 text-center">
            <div className="relative inline-block">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Avatar"
                  className="w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-card"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-brand-surface ring-4 ring-white shadow-card flex items-center justify-center">
                  <User size={30} className="text-brand" />
                </div>
              )}
              <button
                onClick={() => fileRef.current.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 w-7 h-7 bg-brand hover:bg-brand-accent rounded-full flex items-center justify-center ring-2 ring-white transition-colors"
              >
                <Camera size={13} className="text-white" />
              </button>
            </div>
            <p className="font-display text-base font-bold text-brand-dark mt-3 truncate">
              {profile.full_name || 'Your name'}
            </p>
            <p className="text-xs text-gray-500 truncate">{email}</p>
            <button
              onClick={() => fileRef.current.click()}
              className="mt-2 text-xs text-brand hover:underline font-medium"
            >
              Upload photo
            </button>
            <p className="text-[11px] text-gray-400">JPG or PNG, up to 5MB · optional</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />

            {/* Completion */}
            <div className="mt-5 pt-4 border-t border-gray-100 text-left">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-brand-dark">Profile completion</p>
                <span className={`badge ${
                  completion < 40 ? 'bg-red-100 text-red-700' :
                  completion < 80 ? 'bg-amber-100 text-amber-700' :
                  'bg-emerald-100 text-emerald-700'
                }`}>
                  {completion}%
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${completionColor}`}
                  style={{ width: `${completion}%` }}
                />
              </div>
              {completion < 100 ? (
                <p className="text-xs text-gray-500 mt-2">Fill in all required fields to complete your profile.</p>
              ) : (
                <p className="text-xs text-success mt-2 flex items-center gap-1">
                  <CheckCircle size={12} />
                  Profile complete
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Form */}
        <section className="card p-4 sm:p-6">
          <h2 className="font-display text-base font-semibold text-brand-dark mb-5">Personal information</h2>

          <div className="space-y-4">
            <label className="block">
              <FieldLabel icon={Mail}>Email address</FieldLabel>
              <input
                type="email"
                value={email}
                disabled
                className="input bg-gray-50 text-gray-400 cursor-not-allowed"
              />
              <span className="block text-xs text-gray-400 mt-1">Email cannot be changed</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <FieldLabel icon={User} required>Full name</FieldLabel>
                <input
                  type="text"
                  value={profile.full_name}
                  onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))}
                  placeholder="Enter your full name"
                  className="input"
                />
              </label>
              <label className="block">
                <FieldLabel icon={Phone} required>Phone number</FieldLabel>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  placeholder="03XX-XXXXXXX"
                  className="input"
                />
              </label>
            </div>

            <div className="pt-2">
              <p className="eyebrow text-gray-400 mb-3">Location</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <FieldLabel icon={MapPin} required>Province</FieldLabel>
                  <select
                    value={provinceCode}
                    onChange={e => {
                      const code = e.target.value
                      const name = provinces.find(p => p.isoCode === code)?.name || ''
                      setProvinceCode(code)
                      setProfile(p => ({ ...p, province: name, city: '' }))
                    }}
                    className="input"
                  >
                    <option value="">Select province...</option>
                    {provinces.map(p => (
                      <option key={p.isoCode} value={p.isoCode}>{p.name}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <FieldLabel icon={Building2} required>City</FieldLabel>
                  <select
                    value={profile.city}
                    onChange={e => setProfile(p => ({ ...p, city: e.target.value }))}
                    disabled={!provinceCode}
                    className="input disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Select city...</option>
                    {cities.map(c => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <FieldLabel icon={MapPin} required>District</FieldLabel>
                  <input
                    type="text"
                    value={profile.district}
                    onChange={e => setProfile(p => ({ ...p, district: e.target.value }))}
                    placeholder="e.g. Lahore District"
                    className="input"
                  />
                </label>

                <label className="block">
                  <FieldLabel icon={MapPin} optional>Address</FieldLabel>
                  <input
                    type="text"
                    value={profile.address}
                    onChange={e => setProfile(p => ({ ...p, address: e.target.value }))}
                    placeholder="Street address"
                    className="input"
                  />
                </label>
                <label className="block">
                  <FieldLabel icon={Hash} optional>Postal code</FieldLabel>
                  <input
                    type="text"
                    value={profile.postal_code}
                    onChange={e => setProfile(p => ({ ...p, postal_code: e.target.value }))}
                    placeholder="e.g. 54000"
                    className="input"
                  />
                </label>
              </div>
            </div>

            {error && <p className="alert-error">{error}</p>}

            {success && (
              <p className="text-sm text-success bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
                <CheckCircle size={14} />
                Profile saved! Redirecting...
              </p>
            )}

            <div className="pt-2 flex sm:justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn btn-primary w-full sm:w-auto px-6"
              >
                {saving ? <Spinner size="sm" className="border-white border-t-transparent" /> : <Save size={14} />}
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
