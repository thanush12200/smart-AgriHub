import { useEffect, useState, Suspense } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import api from '../api/axiosClient';
import { lazyScene } from '../components/3d/lazyScene';
import { shortDate, today } from '../utils/dates';

const JournalBookScene = lazyScene(() => import('../components/3d/JournalBookScene'));

const emptyEntry = () => ({ title: '', date: today(), activityType: 'sowing', cropName: '', notes: '' });

const JournalPage = () => {
  useDocTitle('Farm Journal');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [form, setForm] = useState(emptyEntry);

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchEntries = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/journal', { params: { type: filter, search } });
      setEntries(data.entries);
    } catch (err) {
      setError('Failed to load journal entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handle = setTimeout(fetchEntries, 300);
    return () => clearTimeout(handle);
  }, [filter, search]);

  const openForm = (entry = null) => {
    if (entry) {
      setEditingId(entry._id);
      setForm({
        title: entry.title,
        date: new Date(entry.date).toISOString().split('T')[0],
        activityType: entry.activityType,
        cropName: entry.cropName || '',
        notes: entry.notes || ''
      });
    } else {
      setEditingId(null);
      setForm(emptyEntry());
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editingId) {
        await api.patch(`/journal/${editingId}`, form);
      } else {
        await api.post('/journal', form);
      }
      setModalOpen(false);
      fetchEntries();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save entry');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this journal entry?')) return;
    try {
      await api.delete(`/journal/${id}`);
      fetchEntries();
    } catch (err) {
      alert('Failed to delete');
    }
  };

  const activityColors = {
    sowing: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    irrigation: 'bg-blue-100 text-blue-800 border-blue-200',
    pesticide: 'bg-red-100 text-red-800 border-red-200',
    fertilizer: 'bg-amber-100 text-amber-800 border-amber-200',
    harvest: 'bg-purple-100 text-purple-800 border-purple-200',
    other: 'bg-slate-100 text-slate-800 border-slate-200',
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fadeIn">
      <section
        className="relative overflow-hidden rounded-[32px]"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0e1e14 60%, #12281c 100%)',
          border: '1px solid rgba(200,97,31,0.2)',
          minHeight: 220,
        }}
      >
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <JournalBookScene className="w-full h-full" />
          </Suspense>
        </div>
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 p-6 md:p-8 min-h-[220px]">
          <div className="flex flex-col justify-end">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
              style={{ background: 'rgba(200,97,31,0.15)', border: '1px solid rgba(200,97,31,0.3)' }}>
              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#f0aa73' }}>
                Field Records
              </span>
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
              Farm Journal
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-7" style={{ color: 'rgba(255,255,255,0.6)' }}>
              Write down what you do on the field and find it again later.
            </p>
          </div>
          <button className="btn-primary" onClick={() => openForm()}>+ New Entry</button>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <input 
          className="input" 
          placeholder="Search notes, crop..."
          aria-label="Search notes, crop"
          value={search} 
          onChange={e => setSearch(e.target.value)} 
        />
        <select className="input" aria-label="Activity" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Activities</option>
          <option value="sowing">Sowing</option>
          <option value="irrigation">Irrigation</option>
          <option value="fertilizer">Fertilizer</option>
          <option value="pesticide">Pesticide</option>
          <option value="harvest">Harvest</option>
          <option value="other">Other</option>
        </select>
      </div>

      {error && <div className="p-4 text-red-600 bg-red-50 rounded-xl">{error}</div>}

      {loading ? (
        <div className="card p-12 text-center text-slate-500">Loading journal...</div>
      ) : entries.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          <p>No journal entries found. Start documenting your farm activities.</p>
        </div>
      ) : (
        <div className="relative border-l-2 border-slate-200 ml-4 space-y-8">
          {entries.map(entry => (
            <div key={entry._id} className="relative pl-6 sm:pl-8">
              {/* Timeline dot */}
              <div className="absolute left-[-9px] top-1.5 h-4 w-4 rounded-full border-4 border-surface-50 bg-brand-500 shadow" />
              
              <div className="card break-words p-5 hover:shadow-md transition">
                <div className="flex justify-between items-start gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activityColors[entry.activityType]}`}>
                        {entry.activityType}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        {shortDate(entry.date)} {new Date(entry.date).getUTCFullYear()}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900">{entry.title}</h3>
                    {entry.cropName && <p className="text-xs font-semibold text-brand-600 mt-0.5">Crop: {entry.cropName}</p>}
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button className="text-xs text-brand-600 hover:text-brand-800 font-semibold" onClick={() => openForm(entry)}>Edit</button>
                    <button className="text-xs text-red-600 hover:text-red-800 font-semibold" onClick={() => handleDelete(entry._id)}>Delete</button>
                  </div>
                </div>
                
                {entry.notes && (
                  <div className="mt-3 whitespace-pre-line text-sm text-slate-600 border-l-2 border-slate-200 pl-3">
                    {entry.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/40 p-4 animate-fadeIn">
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl animate-slideUp" role="dialog" aria-modal="true">
            <h3 className="font-display text-xl text-slate-900 mb-4">{editingId ? 'Edit Entry' : 'New Journal Entry'}</h3>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="field-label" htmlFor="entry-title">Title</label>
                <input id="entry-title" className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required placeholder="E.g., Added NPK 10-26-26" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label" htmlFor="entry-date">Date</label>
                  <input id="entry-date" type="date" className="input" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
                </div>
                <div>
                  <label className="field-label" htmlFor="entry-activityType">Activity</label>
                  <select id="entry-activityType" className="input" value={form.activityType} onChange={e => setForm({...form, activityType: e.target.value})}>
                    <option value="sowing">Sowing</option>
                    <option value="irrigation">Irrigation</option>
                    <option value="fertilizer">Fertilizer</option>
                    <option value="pesticide">Pesticide</option>
                    <option value="harvest">Harvest</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="entry-cropName">Crop Name (Optional)</label>
                <input id="entry-cropName" className="input" value={form.cropName} onChange={e => setForm({...form, cropName: e.target.value})} placeholder="E.g., Wheat" />
              </div>
              <div>
                <label className="field-label" htmlFor="entry-notes">Notes</label>
                <textarea id="entry-notes" className="input min-h-[100px]" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Observations, quantities used, weather condition..."></textarea>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Entry'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JournalPage;
