import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import exifr from 'exifr'
import { supabase } from '../../lib/supabaseClient'
import { ImagePlus, MapPin, FileText, X, Navigation, Send, Mic, Sparkles, Camera, Cpu, Building2, Bell, Lightbulb } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { validateImageFile, MAX_IMAGE_MB } from '../../lib/imageValidation'
import VoiceRecorder from '../../components/shared/VoiceRecorder'

// Numbered card wrapping one part of the form
function Section({ step, icon: Icon, title, hint, required, children }) {
  return (
  <section className="card p-4 sm:p-6">
    <div className="flex items-start gap-3 mb-4">
      <span className="w-8 h-8 rounded-lg bg-brand-surface text-brand flex items-center justify-center shrink-0">
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-sm sm:text-base font-semibold text-brand-dark">
          <span className="text-brand-accent mr-1">{step}.</span>
          {title} {required && <span className="text-danger">*</span>}
        </h2>
        {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
      </div>
    </div>
    {children}
  </section>
)
}

const NEXT_STEPS = [
  { icon: Cpu, title: 'AI checks the photo', text: 'It identifies the issue and suggests how hazardous it is.' },
  { icon: Building2, title: 'Routed to a department', text: 'Infrastructure, Municipal or Traffic, based on the issue.' },
  { icon: Bell, title: 'You get updates', text: 'We notify you as an officer reviews and resolves it.' },
]

const PHOTO_TIPS = [
  'Show the whole problem, not just a close-up',
  'Take it in daylight if you can',
  'Include a landmark so the crew can find it',
]

// Help panel beside the form on large screens
function SubmitAside() {
  return (
    <aside className="hidden lg:block sticky top-6 space-y-4">
      <div className="relative overflow-hidden rounded-xl bg-brand-dark text-white p-5">
        <div className="absolute inset-0 bg-city-grid" aria-hidden="true" />
        <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-brand-accent/30 blur-2xl" aria-hidden="true" />
        <p className="relative eyebrow text-brand-light mb-4">What happens next</p>
        <ol className="relative space-y-4">
          {NEXT_STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Icon size={15} />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-brand-light/90 mt-0.5 leading-relaxed">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="card p-5">
        <p className="flex items-center gap-2 font-display text-sm font-semibold text-brand-dark mb-3">
          <Lightbulb size={15} className="text-warning" />
          Tips for a good photo
        </p>
        <ul className="space-y-2">
          {PHOTO_TIPS.map(tip => (
            <li key={tip} className="flex gap-2 text-xs text-gray-600 leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent mt-1.5 shrink-0" />
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

export default function SubmitComplaint() {
  const navigate = useNavigate()

  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageError, setImageError] = useState('')
  const [voice, setVoice] = useState(null)
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [latitude, setLatitude] = useState(null)
  const [longitude, setLongitude] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [locationSource, setLocationSource] = useState(null) // 'photo' | 'device' | 'manual'
  const [photoNoGps, setPhotoNoGps] = useState(false)

  // Refs guard against slow async work finishing after the user has moved on
  const sourceRef = useRef(null)    // latest locationSource, readable after an await
  const photoReq = useRef(0)        // bumps on every new or removed photo
  const addressReq = useRef(0)      // bumps whenever a pending address lookup should be ignored

  const changeSource = (value) => {
    sourceRef.current = value
    setLocationSource(value)
  }

  const clearLocation = () => {
    addressReq.current++
    setLatitude(null)
    setLongitude(null)
    setAddress('')
    changeSource(null)
  }

  // Reverse-geocode coordinates into the address input
  const fillAddress = async (lat, lng) => {
    const req = ++addressReq.current
    let text
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
      )
      const data = await res.json()
      text = data.display_name || `${lat}, ${lng}`
    } catch {
      text = `${lat}, ${lng}`
    }
    if (req === addressReq.current) setAddress(text)
  }

  // Read GPS from the photo's EXIF data; null when missing or unreadable
  const readPhotoGps = async (file) => {
    try {
      const gps = await exifr.gps(file)
      if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
        return { lat: gps.latitude, lng: gps.longitude }
      }
    } catch (err) {
      console.warn('Could not read photo location:', err)
    }
    return null
  }

  // Only accept a supported image type within the size limit
  const acceptImage = async (file) => {
    if (!file) return

    const problem = validateImageFile(file)
    if (problem) {
      setImageError(problem)
      return
    }

    setImageError('')
    setImage(file)
    setImagePreview(URL.createObjectURL(file))

    // Use the photo's own location when it has one
    const req = ++photoReq.current
    const gps = await readPhotoGps(file)
    if (req !== photoReq.current) return // another photo was picked or this one removed

    if (gps) {
      setPhotoNoGps(false)
      setLocationError('')
      setLatitude(gps.lat)
      setLongitude(gps.lng)
      setAddress('')
      changeSource('photo')
      fillAddress(gps.lat, gps.lng)
    } else {
      setPhotoNoGps(true)
      if (sourceRef.current === 'photo') clearLocation()
    }
  }

  const handleImageChange = (e) => {
    acceptImage(e.target.files[0])
    e.target.value = '' // lets the same file be chosen again after an error
  }

  const handleImageDrop = (e) => {
    e.preventDefault()
    acceptImage(e.dataTransfer.files[0])
  }

  const removeImage = () => {
    setImage(null)
    setImagePreview(null)
    setImageError('')
    photoReq.current++ // ignore a GPS read still in progress
    setPhotoNoGps(false)
    if (sourceRef.current === 'photo') clearLocation()
  }

  const handleGetLocation = () => {
    setLocationLoading(true)
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.')
      setLocationLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        setLatitude(lat)
        setLongitude(lng)
        changeSource('device')

        await fillAddress(lat, lng)

        setLocationLoading(false)
      },
      () => {
        setLocationError('Could not get your location. Please enter it manually.')
        setLocationLoading(false)
      }
    )
  }

  // E2-US5: send the uploaded image to the AI backend for detection.
  const analyzeImage = async (imageUrl) => {
    setAnalyzing(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/complaints/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, complaintId: '' }),
      })

      if (!res.ok) throw new Error('AI analysis request failed')

      const result = await res.json()

      return {
        issueType: result.issueType || 'unknown',
        department: result.department || 'Infrastructure',
        priority: result.priority || 'medium',
        hazardLevel: result.hazardLevel || 'Medium',
        confidence: result.confidence ?? 0,
        boxX1: result.boxX1 ?? null,
        boxY1: result.boxY1 ?? null,
        boxX2: result.boxX2 ?? null,
        boxY2: result.boxY2 ?? null,
      }
    } catch (err) {
      console.error('AI analysis failed, using defaults:', err)
      return {
        issueType: 'unknown',
        department: 'Infrastructure',
        priority: 'medium',
        hazardLevel: 'Medium',
        confidence: 0,
        boxX1: null,
        boxY1: null,
        boxX2: null,
        boxY2: null,
      }
    } finally {
      setAnalyzing(false)
    }
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!image) { setError('Please upload an image of the issue.'); return }
    if (!address) { setError('Please provide a location.'); return }
    if (!description.trim() && !voice) {
      setError('Please type a description or record a voice message.')
      return
    }

    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()

    const fileExt = image.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('complaint-images')
      .upload(fileName, image)

    if (uploadError) {
      setError(uploadError.message)
      setLoading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('complaint-images')
      .getPublicUrl(fileName)

    // Voice description: upload the recording if the citizen made one
    let voiceUrl = null
    if (voice) {
      const baseType = voice.mimeType.split(';')[0]
      const voiceExt = baseType === 'audio/mp4' ? 'm4a' : baseType === 'audio/ogg' ? 'ogg' : 'webm'
      const voicePath = `${user.id}/${Date.now()}.${voiceExt}`

      const { error: voiceUploadError } = await supabase.storage
        .from('complaint-audio')
        .upload(voicePath, voice.blob, { contentType: baseType })

      if (voiceUploadError) {
        setError('The voice message could not be uploaded: ' + voiceUploadError.message)
        setLoading(false)
        return
      }

      voiceUrl = supabase.storage.from('complaint-audio').getPublicUrl(voicePath).data.publicUrl
    }

    // E2-US5 / E2-US6: send image to AI, receive detection result
    const analysis = await analyzeImage(publicUrl)


    const { error: insertError } = await supabase
      .from('complaints')
      .insert({
        citizen_id: user.id,
        image_url: publicUrl,
        description: description.trim(),
        latitude,
        longitude,
        address,
        status: 'pending',
        priority: null,
        department: analysis.department,
        issue_type: analysis.issueType,
        hazard_level: analysis.hazardLevel,
        detection_confidence: analysis.confidence,
        box_x1: analysis.boxX1,
        box_y1: analysis.boxY1,
        box_x2: analysis.boxX2,
        box_y2: analysis.boxY2,
        voice_url: voiceUrl,
        voice_duration: voice ? voice.duration : null,
        location_source: locationSource,
      })

    setLoading(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

        // Confirm the submission to the citizen
    await supabase.from('notifications').insert({
      user_id: user.id,
      message: 'Your complaint has been submitted successfully and is now under review.',
    })

    navigate('/c/complaints')
  }

  const busy = loading || analyzing

  return (
    <div>
      <PageHeader
        eyebrow="New report"
        title="Submit a Complaint"
        subtitle="Add a photo and location. Our AI identifies the issue and sends it to the right department."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] items-start">
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">

        {/* US1: Image upload */}
        <Section step={1} icon={Camera} title="Photo of the issue" hint={`JPG, PNG or WebP · up to ${MAX_IMAGE_MB}MB`} required>
          {!imagePreview ? (
            <label
              htmlFor="image-input"
              onDrop={handleImageDrop}
              onDragOver={(e) => e.preventDefault()}
              className="group block border-2 border-dashed border-gray-300 rounded-xl px-4 py-10 text-center bg-gray-50/60 hover:border-brand-accent hover:bg-brand-surface/60 transition-colors cursor-pointer"
            >
              <span className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-white shadow-card text-brand flex items-center justify-center group-hover:scale-105 transition-transform">
                <ImagePlus size={22} />
              </span>
              <p className="text-sm text-gray-600">
                <span className="text-brand font-semibold sm:hidden">Tap to take or choose a photo</span>
                <span className="hidden sm:inline"><span className="text-brand font-semibold">Click to choose a photo</span>, or drag one here</span>
              </p>
              <input
                id="image-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="relative overflow-hidden rounded-xl">
              <img src={imagePreview} alt="Preview" className="w-full h-56 sm:h-72 object-cover" />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-linear-to-t from-black/60 to-transparent flex items-center justify-between">
                <span className="badge bg-white/90 text-brand"><Sparkles size={11} />AI will analyse this photo</span>
                <button
                  type="button"
                  onClick={removeImage}
                  className="btn bg-white/95 text-gray-700 hover:text-danger px-3 py-1.5 text-xs"
                >
                  <X size={12} />
                  Remove
                </button>
              </div>
            </div>
          )}

          {imageError && <p className="alert-error mt-3">{imageError}</p>}
        </Section>

        {/* US2: Location */}
        <Section
          step={2}
          icon={MapPin}
          title="Location"
          hint={locationSource === 'photo'
            ? 'Taken from your photo. You can correct the address text if needed.'
            : 'Use your GPS location or type the address'}
          required
        >
          <div className="flex flex-col sm:flex-row gap-2">
            {locationSource !== 'photo' && (
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={locationLoading}
                className="btn btn-soft sm:shrink-0"
              >
                {locationLoading ? <Spinner size="sm" /> : <Navigation size={14} />}
                {locationLoading ? 'Locating...' : 'Use my location'}
              </button>
            )}
            <input
              type="text"
              placeholder={locationSource === 'photo' ? 'Finding the address...' : 'Or type the address'}
              value={address}
              onChange={(e) => {
                addressReq.current++ // typing wins over a lookup still in progress
                setAddress(e.target.value)
                if (!sourceRef.current) changeSource('manual')
              }}
              className="input"
            />
          </div>

          {photoNoGps && locationSource !== 'photo' && (
            <p className="text-xs text-warning mt-2">
              This photo has no location data, so please use your location or type the address.
            </p>
          )}

          {locationError && <p className="text-xs text-danger mt-2">{locationError}</p>}

          {latitude && longitude && (
            <p className="inline-flex items-center gap-1 text-xs text-brand bg-brand-surface rounded-md px-2 py-1 mt-2">
              <MapPin size={11} />
              GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              {locationSource === 'photo' && ' · from photo'}
            </p>
          )}
        </Section>

        {/* US3: Description, typed or spoken */}
        <Section step={3} icon={FileText} title="Describe the issue" hint="Type a description, record a voice message, or both">
          <textarea
            rows={4}
            placeholder="e.g. Large pothole in the left lane, about a metre wide..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={255}
            className="input resize-none"
          />
          <p className={`text-xs mt-1 text-right ${description.length >= 255 ? 'text-danger' : 'text-gray-400'}`}>
            {description.length}/255
          </p>

          <div className="mt-3 pt-4 border-t border-dashed border-gray-200">
            <p className="label mb-1">
              <Mic size={14} className="text-brand" />
              Voice description
              <span className="text-xs font-normal text-gray-400">(optional)</span>
            </p>
            <p className="text-xs text-gray-500 mb-3">Can't type? Record up to 2 minutes instead.</p>
            <VoiceRecorder onChange={setVoice} />
          </div>
        </Section>

        {error && <p className="alert-error">{error}</p>}

        {/* Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/c/dashboard')}
            className="btn btn-secondary px-6"
          >
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn btn-primary px-6 sm:min-w-52">
            {busy ? <Spinner size="sm" className="border-white border-t-transparent" /> : <Send size={14} />}
            {analyzing ? 'Analysing image...' : loading ? 'Submitting...' : 'Submit complaint'}
          </button>
        </div>

      </form>

      <SubmitAside />
      </div>
    </div>
  )
}
