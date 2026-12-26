import { useState, Suspense } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import { lazyScene } from '../components/3d/lazyScene';

const CalendarGridScene = lazyScene(() => import('../components/3d/CalendarGridScene'));

const STATIC_CALENDAR_DATA = [
  { id: 1, crop: 'Wheat', type: 'Rabi', region: 'North', sow: [10, 11], harvest: [3, 4] },
  { id: 2, crop: 'Rice (Kharif)', type: 'Kharif', region: 'All', sow: [5, 6, 7], harvest: [9, 10, 11] },
  { id: 3, crop: 'Maize', type: 'Kharif', region: 'All', sow: [5, 6, 7], harvest: [8, 9, 10] },
  { id: 4, crop: 'Cotton', type: 'Kharif', region: 'Central/South', sow: [4, 5, 6], harvest: [9, 10, 11, 12] },
  { id: 5, crop: 'Mustard', type: 'Rabi', region: 'North/Central', sow: [9, 10], harvest: [2, 3] },
  { id: 6, crop: 'Groundnut', type: 'Kharif', region: 'West/South', sow: [5, 6, 7], harvest: [9, 10, 11] },
  { id: 7, crop: 'Sugarcane', type: 'Annual', region: 'All', sow: [1, 2, 3, 9, 10], harvest: [11, 12, 1, 2, 3] },
  { id: 8, crop: 'Chickpea (Gram)', type: 'Rabi', region: 'Central/North', sow: [9, 10, 11], harvest: [2, 3, 4] },
  { id: 9, crop: 'Soybean', type: 'Kharif', region: 'Central', sow: [5, 6, 7], harvest: [9, 10] },
  { id: 10, crop: 'Jowar', type: 'Kharif/Rabi', region: 'Central/South', sow: [6, 7, 9, 10], harvest: [10, 11, 1, 2] },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CropCalendarPage = () => {
  useDocTitle('Crop Calendar');
  const [regionFilter, setRegionFilter] = useState('All');
  const [seasonFilter, setSeasonFilter] = useState('All');

  const filteredData = STATIC_CALENDAR_DATA.filter(item => {
    if (regionFilter !== 'All' && item.region !== 'All' && !item.region.includes(regionFilter)) return false;
    if (seasonFilter !== 'All' && !item.type.includes(seasonFilter)) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fadeIn">
      <section
        className="relative overflow-hidden rounded-[32px] mb-8"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0a1e14 60%, #0e2818 100%)',
          border: '1px solid rgba(41,160,100,0.2)',
          minHeight: 220,
        }}
      >
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <CalendarGridScene className="w-full h-full" />
          </Suspense>
        </div>
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col justify-end p-6 md:p-8 min-h-[220px]">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
            style={{ background: 'rgba(41,160,100,0.15)', border: '1px solid rgba(41,160,100,0.3)' }}>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#7ad5a0' }}>
              Planning Guide
            </span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
            Sowing & Harvest Calendar
          </h1>
          <p className="mt-2 max-w-md text-sm leading-7" style={{ color: 'rgba(255,255,255,0.6)' }}>
            Approximate sowing and harvest months of major Indian crops by region and season. The right time depends on the place and the year.
          </p>
        </div>
      </section>

      <div className="card p-5">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <select className="input w-full sm:w-48" aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
             <option value="All">All Regions</option>
             <option value="North">North India</option>
             <option value="Central">Central India</option>
             <option value="South">South India</option>
             <option value="West">West India</option>
          </select>

          <select className="input w-full sm:w-48" aria-label="Season" value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value)}>
             <option value="All">All Seasons</option>
             <option value="Kharif">Kharif (Monsoon)</option>
             <option value="Rabi">Rabi (Winter)</option>
             <option value="Annual">Annual</option>
          </select>

          <div className="ml-auto flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-emerald-400"></span> Sowing</span>
            <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-amber-400"></span> Harvest</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left sm:table-auto">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="w-28 p-2 font-semibold sm:w-48 sm:p-3 rounded-tl-xl sticky left-0 bg-surface-50 z-10">Crop</th>
                {MONTHS.map(m => (
                  <th key={m} className="py-3 text-center font-semibold sm:w-12 sm:px-3">
                    <span className="sm:hidden" aria-hidden="true">{m[0]}</span>
                    <span className="sr-only sm:not-sr-only">{m}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan="13" className="p-8 text-center text-slate-500">No crops found for these filters.</td>
                </tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-2 sm:p-3 bg-white sticky left-0 z-10">
                      <p className="text-sm font-bold text-slate-900 sm:text-base">{item.crop}</p>
                      <p className="text-[10px] uppercase font-semibold text-slate-500">{item.type} • {item.region}</p>
                    </td>
                    {MONTHS.map((m, idx) => {
                      const monthNum = idx + 1;
                      const isSow = item.sow.includes(monthNum);
                      const isHarvest = item.harvest.includes(monthNum);
                      
                      let bgClass = "bg-transparent";
                      if (isSow && isHarvest) bgClass = "bg-gradient-to-r from-emerald-400 to-amber-400 opacity-80";
                      else if (isSow) bgClass = "bg-emerald-400 opacity-80";
                      else if (isHarvest) bgClass = "bg-amber-400 opacity-80";
                      
                      return (
                        <td key={m} className="px-px py-1 border-l border-slate-50 sm:p-1">
                          <div className={`h-8 w-full rounded pl-0.5 ${bgClass}`}></div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CropCalendarPage;
