import { useEffect, useState, Suspense } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import api from '../api/axiosClient';
import { IS_DEMO } from '../api/mode';
import modelAccuracy from '../data/modelAccuracy.json';
import { FullVersion } from '../components/DemoFooter';
import { lazyScene } from '../components/3d/lazyScene';

const CircuitBoardScene = lazyScene(() => import('../components/3d/CircuitBoardScene'));

const SystemEvalPage = () => {
  useDocTitle('System Evaluation');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(!IS_DEMO);

  useEffect(() => {
    if (IS_DEMO) return; // there is no server to measure

    const runDiagnostics = async () => {
      try {
        // Measure real API latency
        const apiStart = performance.now();
        const res = await api.get('/health');
        const apiLatency = Math.round(performance.now() - apiStart);

        // Measure a real DB read (using an endpoint that touches the database)
        const dbStart = performance.now();
        await api.get('/products', { params: { limit: 1 } });
        const dbReadTime = Math.round(performance.now() - dbStart);

        setReport({
          backend: res.data.status,
          apiLatency: `${apiLatency}ms`,
          dbReadTime: `${dbReadTime}ms`,
          database: 'Connected',
          measuredAt: new Date().toLocaleString(),
        });
      } catch (err) {
        setReport({ error: 'Backend unreachable' });
      } finally {
        setLoading(false);
      }
    };
    runDiagnostics();
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fadeIn">
      <section
        className="relative overflow-hidden rounded-[32px] mb-8"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0a1e14 60%, #0e2818 100%)',
          border: '1px solid rgba(41,160,100,0.2)',
          minHeight: 200,
        }}
      >
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <CircuitBoardScene className="w-full h-full" />
          </Suspense>
        </div>
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col justify-end p-6 md:p-8 min-h-[200px]">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
            style={{ background: 'rgba(41,160,100,0.15)', border: '1px solid rgba(41,160,100,0.3)' }}>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#7ad5a0' }}>
              Academic Review
            </span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
            System Evaluation
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-7" style={{ color: 'rgba(255,255,255,0.6)' }}>
            How the two models were tested, and what this website is made of.
          </p>
        </div>
      </section>

      {loading ? (
        <div className="card p-12 text-center text-slate-500">Running diagnostics...</div>
      ) : report?.error ? (
        <div className="card border-red-200 bg-red-50 p-6 text-red-600">{report.error}</div>
      ) : (
        <div className="space-y-6">
          {/* Live metrics — measured on page load */}
          {report && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">
                Live Measurements (taken at {report.measuredAt})
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="card p-5 border-l-4 border-l-emerald-500">
                  <p className="text-xs font-semibold text-slate-500">API Round-Trip</p>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">{report.apiLatency}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">GET /health response time</p>
                </div>
                <div className="card p-5 border-l-4 border-l-emerald-500">
                  <p className="text-xs font-semibold text-slate-500">DB Query Time</p>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">{report.dbReadTime}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">GET /products (single record)</p>
                </div>
                <div className="card p-5 border-l-4 border-l-brand-500">
                  <p className="text-xs font-semibold text-slate-500">Backend Status</p>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1 capitalize">{report.backend}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">Health check endpoint</p>
                </div>
              </div>
            </div>
          )}

          {/* Written by ml-service/scripts/train_models.py */}
          <div className="card p-5">
            <h3 className="font-display text-xl text-slate-900 mb-1">Machine Learning Models</h3>
            <p className="text-xs text-slate-500 mb-4">
              Trained and tested on generated data, not on data from real farms. Measured on {modelAccuracy.measuredOn} on the
              20% of the rows that the models did not see in training. The generated fertilizer rules overlap, so even a perfect
              model would reach only about 69%.
            </p>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-200 text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-4">Model</th>
                  <th className="py-2 pr-4">Accuracy on generated data</th>
                  <th className="py-2">Rows tested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {modelAccuracy.models.map(m => (
                  <tr key={m.name}>
                    <td className="py-3 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 text-emerald-600 font-bold">{(m.accuracy * 100).toFixed(2)}%</td>
                    <td className="py-3 text-slate-600">{m.tested} of {m.rows}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tech stack — factual */}
          <div className="card p-5">
             <h3 className="font-display text-xl text-slate-900 mb-2">Technical Architecture</h3>
             {IS_DEMO ? (
               <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
                  <li><strong>This demo:</strong> React 18 + Vite, Tailwind CSS. It runs completely in your browser, without a server of its own.</li>
                  <li><strong>Models:</strong> two random forests trained with scikit-learn, written as files and calculated on your device. A test compares them with scikit-learn.</li>
                  <li><strong>Weather:</strong> Open-Meteo.</li>
                  <li><strong><FullVersion>Full version</FullVersion>:</strong> Node.js (Express) with MongoDB and accounts, a FastAPI service for the models, Docker Compose.</li>
               </ul>
             ) : (
               <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
                  <li><strong>Frontend:</strong> React 18 + Vite, Tailwind CSS.</li>
                  <li><strong>Backend:</strong> Node.js (Express), MongoDB Atlas with Mongoose ODM, JWT authentication.</li>
                  <li><strong>ML Service:</strong> FastAPI (Python), scikit-learn Random Forest classifiers.</li>
                  <li><strong>Security:</strong> express-rate-limit, helmet, bcrypt password hashing, CORS whitelist.</li>
                  <li><strong>Deployment:</strong> Docker Compose for local dev, Render (backend + ML) and Vercel (frontend).</li>
               </ul>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemEvalPage;
