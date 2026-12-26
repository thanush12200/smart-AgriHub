import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axiosClient';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function PlantDetection() {
  const [plantImage, setPlantImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [plantResult, setPlantResult] = useState(null);
  const [plantError, setPlantError] = useState('');
  const [plantLoading, setPlantLoading] = useState(false);

  useEffect(() => {
    if (!plantImage) { setImagePreview(''); return; }
    const url = URL.createObjectURL(plantImage);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [plantImage]);

  const onPlantImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPlantError('');
    setPlantResult(null);
    if (!file) { setPlantImage(null); return; }
    if (!ALLOWED_IMAGE_TYPES.has((file.type || '').toLowerCase())) {
      setPlantImage(null);
      setPlantError('Unsupported format. Please upload JPG, PNG, or WEBP.');
      return;
    }
    setPlantImage(file);
  };

  const onPlantDetect = async (e) => {
    e.preventDefault();
    setPlantError('');
    if (!plantImage) { setPlantError('Please upload a plant image first.'); return; }
    const formData = new FormData();
    formData.append('image', plantImage);
    setPlantLoading(true);
    try {
      const { data } = await api.post('/crop/detect-plant', formData);
      setPlantResult(data);
    } catch (err) {
      setPlantError(err.response?.data?.message || 'Plant detection failed');
    } finally {
      setPlantLoading(false);
    }
  };

  const displayPlantName = plantResult
    ? (String(plantResult.plant || '').toLowerCase() === 'unknown' && plantResult.commonName
        ? plantResult.commonName : plantResult.plant)
    : '';

  return (
    <>
      {/* ── Plant Detection ─────────────────── */}
      <motion.section
        variants={item}
        className="rounded-[28px] p-6 md:p-8"
        style={{
          background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(109,40,217,0.04))',
          border: '1px solid rgba(139,92,246,0.2)',
        }}
      >
        <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
          style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)' }}>
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#a78bfa' }}>
            AI Vision
          </span>
        </div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Plant Detection
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Upload a clear photo of a leaf or fruit to detect crop type, health status, and care suggestions.
        </p>
      </motion.section>

      <motion.div variants={item} className="grid gap-5 lg:grid-cols-2">
        <form className="card p-5 md:p-6 space-y-4" onSubmit={onPlantDetect}>
          <label className="block cursor-pointer">
            <input className="sr-only" type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={onPlantImageChange} />
            {imagePreview ? (
              <div className="overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--border-light)' }}>
                <img src={imagePreview} alt="Plant preview" className="h-56 w-full object-cover" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl p-10 transition-all cursor-pointer"
                style={{
                  border: '2px dashed var(--border-strong)',
                  background: 'var(--bg-elevated)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)'
                  e.currentTarget.style.background = 'rgba(139,92,246,0.04)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border-strong)'
                  e.currentTarget.style.background = 'var(--bg-elevated)'
                }}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Click to upload an image</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>JPG, PNG, or WEBP</p>
              </div>
            )}
          </label>

          {plantError && (
            <p className="rounded-xl border px-3 py-2.5 text-sm"
              style={{ background: 'rgba(220,38,38,0.08)', borderColor: 'rgba(220,38,38,0.2)', color: '#dc2626' }}>
              {plantError}
            </p>
          )}
          <button
            className="btn-primary w-full py-3"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)' }}
            disabled={plantLoading || !plantImage}
            type="submit"
          >
            {plantLoading ? (
              <span className="flex items-center gap-2 justify-center">
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" opacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
                </svg>
                Detecting…
              </span>
            ) : '🔬 Detect Plant'}
          </button>
        </form>

        <section className="card p-5 md:p-6">
          <p className="section-label" style={{ color: '#7c3aed' }}>Detection Result</p>
          <h3 className="section-title mt-1">Plant Analysis</h3>

          {!plantResult ? (
            <div className="mt-6 flex flex-col items-center text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <span className="text-4xl mb-3 opacity-50">🔬</span>
              <p className="text-sm">Upload an image and run detection.</p>
            </div>
          ) : (
            <motion.div className="mt-4 space-y-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="rounded-2xl p-4"
                style={{ background: 'rgba(139,92,246,0.08)', borderLeft: '3px solid #7c3aed' }}>
                <p className="text-xl font-display font-bold capitalize" style={{ color: 'var(--text-primary)' }}>
                  {displayPlantName}
                </p>
                {plantResult.commonName && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Common: {plantResult.commonName}</p>}
                {plantResult.scientificName && <p className="text-xs italic mt-0.5" style={{ color: 'var(--text-muted)' }}>{plantResult.scientificName}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}>
                  <p className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>Confidence</p>
                  <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                    {Math.round(Number(plantResult.confidence || 0) * 100)}%
                  </p>
                </div>
                <div className="rounded-2xl p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}>
                  <p className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>Health Status</p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{plantResult.healthStatus}</p>
                </div>
              </div>

              {plantResult.message && (
                <p className="rounded-xl px-3 py-2.5 text-sm" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)', color: '#d97706' }}>
                  {plantResult.message}
                </p>
              )}
              {plantResult.description && (
                <div className="rounded-2xl p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}>
                  <p className="text-xs mb-1 font-semibold" style={{ color: 'var(--text-muted)' }}>Analysis</p>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{plantResult.description}</p>
                </div>
              )}
              {plantResult.detectedIssues?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Detected Issues</p>
                  {plantResult.detectedIssues.map((issue, i) => (
                    <p key={i} className="mb-1.5 flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
                      style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.18)', color: '#d97706' }}>
                      <span>⚠️</span><span>{issue}</span>
                    </p>
                  ))}
                </div>
              )}
              {plantResult.topMatches?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Top Matches</p>
                  {plantResult.topMatches.map((match) => (
                    <div key={match.crop} className="mb-1.5 flex items-center justify-between rounded-xl px-3 py-2"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}>
                      <span className="text-sm font-medium capitalize" style={{ color: 'var(--text-primary)' }}>{match.crop}</span>
                      <span className="text-xs font-bold rounded-full px-2 py-0.5" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)', border: '1px solid var(--border-light)' }}>
                        {Math.round(match.score * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {plantResult.careTips?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>🌱 Care Tips</p>
                  {plantResult.careTips.map((tip, i) => (
                    <p key={i} className="mb-1.5 rounded-xl px-3 py-2 text-sm"
                      style={{ background: 'rgba(26,122,76,0.08)', border: '1px solid rgba(26,122,76,0.18)', color: 'var(--brand-500)' }}>
                      {tip}
                    </p>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </section>
      </motion.div>
    </>
  );
}
