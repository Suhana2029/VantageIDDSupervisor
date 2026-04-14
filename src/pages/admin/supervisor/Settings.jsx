import { useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import { supabase } from "@/lib/supabaseClient"

const PASSWORD_POLICY = [
  { id: 'length',    label: 'At least 8 characters',           test: (p) => p.length >= 8 },
  { id: 'uppercase', label: 'At least one uppercase letter',   test: (p) => /[A-Z]/.test(p) },
  { id: 'lowercase', label: 'At least one lowercase letter',   test: (p) => /[a-z]/.test(p) },
  { id: 'number',    label: 'At least one number',             test: (p) => /[0-9]/.test(p) },
  { id: 'special',   label: 'At least one special character',  test: (p) => /[^A-Za-z0-9]/.test(p) },
]

export default function Settings() {
  const { fullName, email, role, org_id } = useAuth()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword,     setNewPassword]     = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrent,     setShowCurrent]     = useState(false)
  const [showNew,         setShowNew]         = useState(false)
  const [showConfirm,     setShowConfirm]     = useState(false)
  const [saving,          setSaving]          = useState(false)
  const [success,         setSuccess]         = useState(false)
  const [error,           setError]           = useState(null)
  const [avatar,          setAvatar]          = useState(null)
  const [avatarPreview,   setAvatarPreview]   = useState(null)
  const [photoSaved, setPhotoSaved] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('vantage_idd_avatar')
    if (saved) setAvatarPreview(saved)
  }, [])

  const policyResults = PASSWORD_POLICY.map(rule => ({
    ...rule,
    passed: newPassword.length > 0 ? rule.test(newPassword) : null,
  }))

  const allPolicyPassed = newPassword.length > 0 && policyResults.every(r => r.passed)

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatar(file)
    setPhotoSaved(false)
    const reader = new FileReader()
    reader.onload = (ev) => {
      setAvatarPreview(ev.target.result)
    }
    reader.readAsDataURL(file)
  }

  const handleChangePassword = async () => {
    setError(null)
    setSuccess(false)

    if (!currentPassword) {
      setError("Please enter your current password.")
      return
    }
    if (!newPassword) {
      setError("Please enter a new password.")
      return
    }
    if (!allPolicyPassed) {
      setError("New password does not meet the password policy.")
      return
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.")
      return
    }
    if (newPassword === currentPassword) {
      setError("New password must be different from your current password.")
      return
    }

    setSaving(true)
    try {
      // Re-authenticate with current password first
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      })
      if (signInError) {
        setError("Current password is incorrect.")
        setSaving(false)
        return
      }

      // Update to new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })
      if (updateError) {
        setError(updateError.message)
        setSaving(false)
        return
      }

      setSuccess(true)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      setError("Something went wrong. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const initials = fullName?.split(' ').map(n => n[0]).join('') ?? 'SU'

  const frozenField = (label, value) => (
    <div key={label}>
      <label style={{
        display: 'block',
        fontSize: '0.75rem',
        fontWeight: 600,
        color: '#6B7280',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: 6,
      }}>
        {label}
      </label>
      <div style={{
        background: '#F9FAFB',
        border: '1px solid #E5E7EB',
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: '0.875rem',
        color: '#9CA3AF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span>{value ?? '—'}</span>
        <span style={{ fontSize: '0.7rem', color: '#D1D5DB' }}>
          🔒 Read only
        </span>
      </div>
    </div>
  )

  return (
    <section className="min-h-screen bg-[#F5F3FF] p-6">
      <div className="flex flex-col gap-6" style={{ maxWidth: 680 }}>

        {/* HEADER */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Settings
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: 4 }}>
            Manage your profile and account security
          </p>
        </div>

        {/* PROFILE CARD */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 20px' }}>
            Profile
          </h2>

          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
            <div style={{ position: 'relative' }}>
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Profile"
                  style={{
                    width: 72, height: 72, borderRadius: '50%',
                    objectFit: 'cover', border: '3px solid #EDE9FE',
                  }}
                />
              ) : (
                <div style={{
                  width: 72, height: 72, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7B4DFF 0%, #B06CFF 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.25rem', fontWeight: 700, color: '#fff',
                  border: '3px solid #EDE9FE',
                }}>
                  {initials}
                </div>
              )}
              <label style={{
                position: 'absolute', bottom: 0, right: 0,
                width: 24, height: 24, borderRadius: '50%',
                background: '#7B4DFF', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid #fff',
              }}>
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24"
                  stroke="#fff" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: 0 }}>
                {fullName ?? '—'}
              </p>
              <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '2px 0 0' }}>
                {email ?? '—'}
              </p>
              <div>
                <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '2px 0 0' }}>
                  Click the camera icon to change your photo
                </p>
                {avatarPreview && !photoSaved && (
                  <button
                    onClick={() => {
                      localStorage.setItem('vantage_idd_avatar', avatarPreview)
                      window.dispatchEvent(new Event('vantage_idd_avatar_updated'))
                      setPhotoSaved(true)
                      setTimeout(() => setPhotoSaved(false), 3000)
                    }}
                    style={{
                      marginTop: 10,
                      background: '#7B4DFF',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 20px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Save Photo
                  </button>
                )}
                {photoSaved && (
                  <p style={{ 
                    fontSize: '0.75rem', color: '#065F46', 
                    marginTop: 8, fontWeight: 500 
                  }}>
                    ✓ Photo saved successfully
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Frozen fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {frozenField('Full Name', fullName)}
            {frozenField('Email Address', email)}
            {frozenField('Role', role === 'supervisor' ? 'Supervisor' : role)}
            {frozenField('Organization ID', org_id)}
          </div>

          <p style={{
            fontSize: '0.75rem', color: '#9CA3AF',
            marginTop: 16, padding: '10px 14px',
            background: '#F9FAFB', borderRadius: 8,
            border: '1px solid #F3F4F6',
          }}>
            Profile details are managed by your organization administrator 
            and cannot be changed here.
          </p>
        </div>

        {/* CHANGE PASSWORD CARD */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6
          shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#1F2937', margin: '0 0 6px' }}>
            Change Password
          </h2>
          <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '0 0 24px' }}>
            Choose a strong password to keep your account secure.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Current password */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.75rem', fontWeight: 600,
                color: '#374151', textTransform: 'uppercase',
                letterSpacing: '0.05em', marginBottom: 6,
              }}>
                Current Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  style={{
                    width: '100%', padding: '10px 40px 10px 14px',
                    border: '1px solid #E5E7EB', borderRadius: 8,
                    fontSize: '0.875rem', color: '#1F2937',
                    outline: 'none', boxSizing: 'border-box',
                    background: '#fff',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(p => !p)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#9CA3AF', fontSize: 14,
                  }}
                >
                  {showCurrent ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {/* New password */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.75rem', fontWeight: 600,
                color: '#374151', textTransform: 'uppercase',
                letterSpacing: '0.05em', marginBottom: 6,
              }}>
                New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                  style={{
                    width: '100%', padding: '10px 40px 10px 14px',
                    border: `1px solid ${
                      newPassword.length > 0 && !allPolicyPassed 
                        ? '#EF4444' 
                        : allPolicyPassed 
                          ? '#10B981' 
                          : '#E5E7EB'
                    }`,
                    borderRadius: 8,
                    fontSize: '0.875rem', color: '#1F2937',
                    outline: 'none', boxSizing: 'border-box',
                    background: '#fff',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(p => !p)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#9CA3AF', fontSize: 14,
                  }}
                >
                  {showNew ? '🙈' : '👁'}
                </button>
              </div>

              {/* Password policy checklist */}
              {newPassword.length > 0 && (
                <div style={{
                  marginTop: 10, padding: 12,
                  background: '#F9FAFB', borderRadius: 8,
                  border: '1px solid #E5E7EB',
                }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 600, color: '#6B7280', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Password Requirements
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {policyResults.map(rule => (
                      <div key={rule.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          width: 16, height: 16, borderRadius: '50%',
                          background: rule.passed ? '#ECFDF5' : '#FEE2E2',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, flexShrink: 0,
                        }}>
                          {rule.passed ? '✓' : '✗'}
                        </span>
                        <span style={{
                          fontSize: '0.75rem',
                          color: rule.passed ? '#065F46' : '#991B1B',
                        }}>
                          {rule.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm new password */}
            <div>
              <label style={{
                display: 'block', fontSize: '0.75rem', fontWeight: 600,
                color: '#374151', textTransform: 'uppercase',
                letterSpacing: '0.05em', marginBottom: 6,
              }}>
                Confirm New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your new password"
                  style={{
                    width: '100%', padding: '10px 40px 10px 14px',
                    border: `1px solid ${
                      confirmPassword.length > 0 && newPassword !== confirmPassword
                        ? '#EF4444'
                        : confirmPassword.length > 0 && newPassword === confirmPassword
                          ? '#10B981'
                          : '#E5E7EB'
                    }`,
                    borderRadius: 8,
                    fontSize: '0.875rem', color: '#1F2937',
                    outline: 'none', boxSizing: 'border-box',
                    background: '#fff',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(p => !p)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#9CA3AF', fontSize: 14,
                  }}
                >
                  {showConfirm ? '🙈' : '👁'}
                </button>
              </div>
              {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                <p style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: 4 }}>
                  Passwords do not match
                </p>
              )}
              {confirmPassword.length > 0 && newPassword === confirmPassword && (
                <p style={{ fontSize: '0.75rem', color: '#10B981', marginTop: 4 }}>
                  Passwords match
                </p>
              )}
            </div>

          </div>

          {/* Password policy note */}
          <div style={{
            marginTop: 20, padding: 14,
            background: '#EFF6FF', borderRadius: 8,
            border: '1px solid #BFDBFE',
          }}>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#1D4ED8', margin: '0 0 6px' }}>
              Password Policy
            </p>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.75rem', color: '#3B82F6', lineHeight: 1.8 }}>
              <li>Minimum 8 characters</li>
              <li>Must contain uppercase and lowercase letters</li>
              <li>Must contain at least one number</li>
              <li>Must contain at least one special character (!@#$%^&*)</li>
              <li>Cannot be the same as your current password</li>
              <li>Passwords are encrypted and never stored in plain text</li>
            </ul>
          </div>

          {/* Error / success messages */}
          {error && (
            <div style={{
              marginTop: 16, padding: 12,
              background: '#FEF2F2', borderRadius: 8,
              border: '1px solid #FEE2E2',
              fontSize: '0.875rem', color: '#991B1B',
            }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{
              marginTop: 16, padding: 12,
              background: '#ECFDF5', borderRadius: 8,
              border: '1px solid #A7F3D0',
              fontSize: '0.875rem', color: '#065F46',
            }}>
              Password changed successfully.
            </div>
          )}

          {/* Save button */}
          <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={handleChangePassword}
              disabled={saving || !currentPassword || !allPolicyPassed || newPassword !== confirmPassword}
              style={{
                background: saving || !currentPassword || !allPolicyPassed || newPassword !== confirmPassword
                  ? '#E5E7EB' : '#7B4DFF',
                color: saving || !currentPassword || !allPolicyPassed || newPassword !== confirmPassword
                  ? '#9CA3AF' : '#fff',
                border: 'none', borderRadius: 8,
                padding: '10px 28px', fontSize: '0.875rem',
                fontWeight: 600, cursor: saving ? 'wait'
                  : (!currentPassword || !allPolicyPassed || newPassword !== confirmPassword)
                    ? 'not-allowed' : 'pointer',
                transition: 'background 0.2s',
              }}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

      </div>
    </section>
  )
}
