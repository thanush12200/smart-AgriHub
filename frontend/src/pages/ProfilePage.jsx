import { useState, Suspense } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import api from '../api/axiosClient';
import { IS_DEMO } from '../api/mode';
import { useAuth } from '../context/AuthContext';
import { lazyScene } from '../components/3d/lazyScene';

const ProfileAvatarScene = lazyScene(() => import('../components/3d/ProfileAvatarScene'));

const ProfilePage = () => {
  useDocTitle('Profile');
  const { user, updateUser } = useAuth();
  
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    region: user?.region || '',
    language: user?.language || 'en'
  });
  const [profileStatus, setProfileStatus] = useState({ loading: false, msg: '', type: '' });

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdStatus, setPwdStatus] = useState({ loading: false, msg: '', type: '' });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileStatus({ loading: true, msg: '', type: '' });
    try {
      const { data } = await api.patch('/auth/profile', profileForm);
      updateUser(data.user);
      setProfileStatus({ loading: false, msg: 'Profile updated successfully', type: 'success' });
    } catch (err) {
      setProfileStatus({ loading: false, msg: err.response?.data?.message || 'Update failed', type: 'error' });
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdStatus({ loading: false, msg: 'New passwords do not match', type: 'error' });
      return;
    }
    setPwdStatus({ loading: true, msg: '', type: '' });
    try {
      await api.patch('/auth/password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword
      });
      setPwdStatus({ loading: false, msg: 'Password changed successfully', type: 'success' });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdStatus({ loading: false, msg: err.response?.data?.message || 'Password change failed', type: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fadeIn">
      <section
        className="relative overflow-hidden rounded-[32px]"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0a1e14 60%, #0e2818 100%)',
          border: '1px solid rgba(41,160,100,0.2)',
          minHeight: 200,
        }}
      >
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <ProfileAvatarScene className="w-full h-full" />
          </Suspense>
        </div>
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col justify-end p-6 md:p-8 min-h-[200px]">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
            style={{ background: 'rgba(41,160,100,0.15)', border: '1px solid rgba(41,160,100,0.3)' }}>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#7ad5a0' }}>
              {IS_DEMO ? 'Guest' : 'Account'}
            </span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
            Your Profile
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-7" style={{ color: 'rgba(255,255,255,0.6)' }}>
            {IS_DEMO
              ? 'Your name and your town. The town decides which weather you see.'
              : 'Manage personal details, location preferences, language, and account security from one place.'}
          </p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        {/* Left Column: Avatar & Basic Info */}
        <div className="card p-6 h-fit min-w-0 break-words text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700">
            {user?.name?.[0]?.toUpperCase() || 'F'}
          </div>
          <h2 className="mt-4 font-display text-xl text-slate-900">{user?.name}</h2>
          <p className="text-sm text-slate-500">{IS_DEMO ? user?.region : user?.email}</p>
          {!IS_DEMO && (
            <div className="mt-4 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Role: <span className="ml-1 capitalize text-slate-900">{user?.role}</span>
            </div>
          )}
        </div>

        {/* Right Column: Forms */}
        <div className="space-y-6">
          {/* Profile Form */}
          <div className="card p-6">
            <h3 className="section-title text-xl">Personal Information</h3>
            <form className="mt-4 space-y-4" onSubmit={handleProfileUpdate}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="profile-name">{IS_DEMO ? 'Name' : 'Full Name'}</label>
                  <input id="profile-name" className="input" value={profileForm.name} onChange={(e) => setProfileForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="field-label" htmlFor="profile-region">{IS_DEMO ? 'Town' : 'Region'}</label>
                  <input id="profile-region" className="input" value={profileForm.region} onChange={(e) => setProfileForm(p => ({ ...p, region: e.target.value }))} />
                </div>
              </div>
              {!IS_DEMO && (
                <div>
                  <label className="field-label">Language Preference</label>
                  <select className="input" value={profileForm.language} onChange={(e) => setProfileForm(p => ({ ...p, language: e.target.value }))}>
                    <option value="en">English</option>
                    <option value="hi">हिंदी (Hindi)</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                    <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  </select>
                </div>
              )}
              {profileStatus.msg && (
                <p className={`text-sm ${profileStatus.type === 'error' ? 'text-red-600' : 'text-brand-600'}`}>
                  {profileStatus.msg}
                </p>
              )}
              <button className="btn-primary" type="submit" disabled={profileStatus.loading}>
                {profileStatus.loading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Password Form */}
          {!IS_DEMO && (
            <div className="card p-6">
              <h3 className="section-title text-xl">Change Password</h3>
              <form className="mt-4 space-y-4" onSubmit={handlePasswordChange}>
                <div>
                  <label className="field-label">Current Password</label>
                  <input className="input" type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm(p => ({ ...p, currentPassword: e.target.value }))} required />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label">New Password</label>
                    <input className="input" type="password" minLength={6} value={pwdForm.newPassword} onChange={(e) => setPwdForm(p => ({ ...p, newPassword: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="field-label">Confirm New Password</label>
                    <input className="input" type="password" minLength={6} value={pwdForm.confirmPassword} onChange={(e) => setPwdForm(p => ({ ...p, confirmPassword: e.target.value }))} required />
                  </div>
                </div>
                {pwdStatus.msg && (
                  <p className={`text-sm ${pwdStatus.type === 'error' ? 'text-red-600' : 'text-brand-600'}`}>
                    {pwdStatus.msg}
                  </p>
                )}
                <button className="btn-secondary text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300" type="submit" disabled={pwdStatus.loading}>
                  {pwdStatus.loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
