import { useEffect, useState, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/axiosClient';
import { IS_DEMO } from '../api/mode';
import { prepareModel } from '../api/prepareModel';
import useDocTitle from '../hooks/useDocTitle';
import useScrollToResult from '../hooks/useScrollToResult';
import { motion } from 'framer-motion';
import { lazyScene } from '../components/3d/lazyScene';
import OnlyInFullVersion from '../components/OnlyInFullVersion';
import PlantDetection from '../components/PlantDetection';
import { typedNumber } from '../utils/typedNumber';

const SoilLayersScene = lazyScene(() => import('../components/3d/SoilLayersScene'));

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function CropPredictionPage() {
  useDocTitle('Crop Prediction');
  const { state } = useLocation();
  const [input, setInput] = useState(state?.prefill || { N: 50, P: 50, K: 50, temperature: 28, humidity: 70, ph: 6.5, rainfall: 120 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const resultPlace = useScrollToResult(result);

  useEffect(() => prepareModel('crop'), []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/crop/predict', input);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="space-y-6" variants={container} initial="hidden" animate="show">

      {/* ── Hero with 3D soil layers ─────────── */}
      <motion.section
        variants={item}
        className="relative overflow-hidden rounded-[32px]"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0d1f15 60%, #0a1a10 100%)',
          border: '1px solid rgba(41,160,100,0.2)',
          minHeight: 220,
        }}
      >
        {/* 3D scene right side */}
        <div className="absolute right-0 top-0 bottom-0 w-[55%] hidden lg:block">
          <Suspense fallback={null}>
            <SoilLayersScene className="w-full h-full" />
          </Suspense>
        </div>
        {/* gradient fade */}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />

        <div className="relative z-10 p-6 md:p-8 flex flex-col justify-end min-h-[220px]">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-4 w-fit"
            style={{ background: 'rgba(41,160,100,0.15)', border: '1px solid rgba(41,160,100,0.28)' }}>
            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#7ad5a0' }}>
              Agronomy Lab
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Predict the best crops<br/>
            <span style={{ color: '#7ad5a0' }}>for your field.</span>
          </h1>
          <p className="mt-2 max-w-md text-sm leading-6" style={{ color: 'rgba(255,255,255,0.6)' }}>
            Enter your soil and climate values. A small model ranks the crops and says how sure it is.
          </p>
        </div>
      </motion.section>

      {/* ── Prediction form + results ─────────── */}
      <motion.div variants={item} className="grid gap-5 lg:grid-cols-2">
        <form className="card p-5 md:p-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <p className="section-label">Field Inputs</p>
            <h2 className="section-title mt-1">Soil and climate profile</h2>
          </div>

          {/* NPK Sliders */}
          <div>
            <label className="field-label">NPK Values (Soil Nutrient Levels)</label>
            <div className="space-y-3 mt-1.5">
              {[{key:'N',label:'Nitrogen',color:'#41b878',max:140},{key:'P',label:'Phosphorus',color:'#38bdf8',max:140},{key:'K',label:'Potassium',color:'#f0aa73',max:210}].map(item => (
                <div key={item.key}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center"
                        style={{ background: `${item.color}18`, color: item.color, border: `1px solid ${item.color}30` }}>
                        {item.key}
                      </span>
                      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{item.label}</span>
                    </div>
                    <span className="text-sm font-bold" style={{ color: item.color }}>{input[item.key]}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="range" min={0} max={item.max} value={input[item.key]} aria-label={item.label}
                      onChange={(e) => setInput({ ...input, [item.key]: Number(e.target.value) })}
                      className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
                      style={{ accentColor: item.color }} />
                    <input className="input w-20 text-center text-sm" type="number" step="any" min={0} max={item.max} required aria-label={item.label}
                      value={input[item.key]} onChange={(e) => setInput({ ...input, [item.key]: typedNumber(e) })} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Climate inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="crop-temperature">Temperature (°C)</label>
              <input id="crop-temperature" className="input" type="number" required step="any" value={input.temperature}
                onChange={(e) => setInput({ ...input, temperature: typedNumber(e) })} />
            </div>
            <div>
              <label className="field-label" htmlFor="crop-humidity">Humidity (%)</label>
              <input id="crop-humidity" className="input" type="number" required step="any" min={0} max={100} value={input.humidity}
                onChange={(e) => setInput({ ...input, humidity: typedNumber(e) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="crop-ph">Soil pH</label>
              <input id="crop-ph" className="input" type="number" required step="any" min={0} max={14} value={input.ph}
                onChange={(e) => setInput({ ...input, ph: typedNumber(e) })} />
            </div>
            <div>
              <label className="field-label" htmlFor="crop-rainfall">Rainfall (mm)</label>
              <input id="crop-rainfall" className="input" type="number" required step="any" min={0} value={input.rainfall}
                onChange={(e) => setInput({ ...input, rainfall: typedNumber(e) })} />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border px-3 py-2.5 text-sm"
              style={{ background: 'rgba(220,38,38,0.08)', borderColor: 'rgba(220,38,38,0.2)', color: '#dc2626' }}>
              {error}
            </p>
          )}
          <div className="sticky-action">
            <button className="btn-primary w-full py-3" disabled={loading} type="submit">
              {loading ? (
                <span className="flex items-center gap-2 justify-center">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" opacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
                  </svg>
                  Analyzing…
                </span>
              ) : '🌱 Predict Crops'}
            </button>
          </div>
        </form>

        <section className="card scroll-mt-24 p-5 md:p-6" ref={resultPlace} aria-live="polite">
          <p className="section-label">Results</p>
          <h3 className="section-title mt-1">Recommendations</h3>
          {!result ? (
            <div className="mt-6 flex flex-col items-center justify-center text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 opacity-40">
                <path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8c0 5.5-4.5 10-10 10Z"/>
                <path d="M2 21c0-3 1.9-5.5 4.5-6.3"/>
              </svg>
              <p className="text-sm">Run a prediction to see ranked crops here.</p>
            </div>
          ) : (
            <motion.div
              className="mt-4 space-y-4"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {/* Confidence hero */}
              <div className="rounded-2xl p-4 relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, rgba(26,122,76,0.12), rgba(26,122,76,0.06))', border: '1px solid rgba(26,122,76,0.22)' }}>
                <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--brand-500)' }}>
                  Model Confidence
                </p>
                <p className="text-4xl font-display font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  {Math.round(result.confidence * 100)}%
                </p>
                <div className="mt-2 h-1.5 rounded-full" style={{ background: 'var(--border-light)' }}>
                  <motion.div
                    className="h-1.5 rounded-full"
                    style={{ background: 'linear-gradient(90deg, var(--brand-500), var(--brand-600))' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round(result.confidence * 100)}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
              </div>

              {/* Recommendations */}
              <div className="space-y-2">
                {result.recommendations.filter((rec) => rec.score >= 0.005).map((rec, idx) => (
                  <div
                    key={rec.crop}
                    className="rounded-2xl p-3.5"
                    style={{
                      background: idx === 0 ? 'rgba(26,122,76,0.1)' : 'var(--bg-elevated)',
                      border: idx === 0 ? '1px solid rgba(26,122,76,0.28)' : '1px solid var(--border-light)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold capitalize" style={{ color: idx === 0 ? 'var(--brand-500)' : 'var(--text-primary)' }}>
                        {idx === 0 ? '🏆 ' : `${idx + 1}. `}{rec.crop}
                      </span>
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{
                        background: 'var(--bg-card)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-light)',
                      }}>
                        {Math.round(rec.score * 100)}%
                      </span>
                    </div>
                    {rec.season && (
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs [&>span]:whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        <span>🗓 {rec.season}</span>
                        <span>💧 {rec.waterNeed}</span>
                        <span>📅 {rec.growthDays} days</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Feature importance */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Feature Importance
                </p>
                <p className="mb-3 mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  How much each value counts in this model, the same for every field.
                </p>
                {result.featureImportance.map((feat) => (
                  <div key={feat.feature} className="mb-2.5">
                    <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
                      <span className="capitalize">{feat.feature}</span>
                      <span className="font-semibold">{Math.round(feat.importance * 100)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'var(--border-light)' }}>
                      <motion.div
                        className="h-1.5 rounded-full"
                        style={{ background: 'linear-gradient(90deg, var(--brand-500), #7ad5a0)' }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.round(feat.importance * 100)}%` }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </section>
      </motion.div>

      {IS_DEMO ? (
        <OnlyInFullVersion title="Photo check">Naming a plant and its diseases from a photo</OnlyInFullVersion>
      ) : <PlantDetection />}
    </motion.div>
  );
}
