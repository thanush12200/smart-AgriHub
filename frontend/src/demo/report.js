import { withoutMarks } from './withoutMarks.js';

const percent = (share) => `${Number((share * 100).toFixed(1))}%`;
const capital = (word) => word[0].toUpperCase() + word.slice(1);

// What the report says, as [heading, lines].
export function reportSections({ analytics, crop, fertilizer, weather }) {
  const { summary, soilHealth } = analytics;
  return [
    ['Summary', [
      `Crop predictions: ${summary.cropPredictions}`,
      `Fertilizer recommendations: ${summary.fertilizerRecommendations}`,
      `Questions to the assistant: ${summary.chatQueries}`
    ]],
    crop && ['Latest crop recommendation', crop.output.filter(({ score }) => score > 0).map((row) => `${capital(row.crop)}: ${percent(row.score)}`)],
    fertilizer && ['Latest fertilizer recommendation', [`${fertilizer.output.fertilizer}, ${fertilizer.output.dosageKgPerAcre} kg per acre`]],
    soilHealth.length > 0 && ['Soil values of the latest prediction', soilHealth.map(({ metric, value }) => `${metric}: ${value}`)],
    weather
      ? [`Weather warnings for ${[weather.current.region, weather.current.area].filter(Boolean).join(', ')}`, [
        ...(weather.alerts.length ? weather.alerts.map(({ date, message }) => `${date}: ${message}`) : ['No warning in the forecast.']),
        'Weather data by Open-Meteo.com (CC BY 4.0), warnings worked out by this website'
      ]]
      : ['Weather warnings', ['The weather could not be loaded.']],
    ['Please note', ['The recommendations are a demonstration. The models learned from generated example data, not from field trials.']]
  ].filter(Boolean);
}

// The font of the report has the letters of Western Europe only. It would leave out the "ā" of a town in India.
const printable = (text) => text.replace(/[^\u0000-\u00ff]/g, (letter) => withoutMarks(letter));

export async function buildReport(sections, createdAt) {
  const { jsPDF } = await import('jspdf');
  const page = new jsPDF();
  const [left, top, bottom] = [20, 22, 280];
  let y = top;

  function write(text, size, space, style = 'normal') {
    page.setFont('helvetica', style).setFontSize(size);
    for (const line of page.splitTextToSize(printable(text), 170)) {
      if (y > bottom) {
        page.addPage();
        y = top;
      }
      page.text(line, left, y);
      y += space;
    }
  }

  write('Smart Agri Hub: farm report', 18, 9, 'bold');
  write(createdAt.toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }), 10, 6);
  for (const [heading, lines] of sections) {
    y += 6;
    write(heading, 13, 7, 'bold');
    lines.forEach((line) => write(line, 11, 6));
  }
  return page.output('blob');
}
