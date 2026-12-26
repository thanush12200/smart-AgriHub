import { savedChats } from './chat.js';
import { savedPredictions } from './predictions.js';
import { currentUser } from './profile.js';
import { buildReport, reportSections } from './report.js';

const soilValues = ({ type, input }) =>
  (type === 'crop' ? [input.N, input.P, input.K] : [input.nitrogen, input.phosphorous, input.potassium]);

export const dashboardRoutes = ({ store, weatherFor, now }) => {
  function analyse() {
    const crops = savedPredictions(store, 'crop');
    const [latest] = savedPredictions(store);
    return {
      summary: {
        cropPredictions: crops.length,
        fertilizerRecommendations: savedPredictions(store, 'fertilizer').length,
        chatQueries: savedChats(store).length
      },
      cropYieldTrend: crops.slice(0, 5)
        .map(({ confidence }, at) => ({ label: `Run ${crops.length - at}`, confidence: Number((confidence * 100).toFixed(2)) }))
        .reverse(),
      soilHealth: latest
        ? soilValues(latest).map((value, at) => ({ metric: ['Nitrogen (N)', 'Phosphorus (P)', 'Potassium (K)'][at], value }))
        : [],
      alerts: [] // the page takes them from the weather
    };
  }

  return {
    'GET /dashboard/analytics': analyse,

    'GET /dashboard/report/pdf': async () => {
      const weather = await weatherFor(currentUser(store).region).catch(() => null);
      const [crop] = savedPredictions(store, 'crop');
      const [fertilizer] = savedPredictions(store, 'fertilizer');
      return buildReport(reportSections({ analytics: analyse(), crop, fertilizer, weather }), now());
    }
  };
};
