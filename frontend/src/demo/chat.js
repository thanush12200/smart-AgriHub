import { HttpError } from './httpError.js';

const KHARIF = 'For Kharif season, prioritize paddy, maize, or cotton based on rainfall. Start seed treatment before sowing.';
const RABI = 'For Rabi season, wheat and pulses perform well with moderate irrigation and weed control.';

// The tips are those of chatbot_query in ml-service/app/main.py. The first rule that fits answers,
// so the special ones come first: "yellow mosaic" is a virus, not a lack of nitrogen.
const RULES = [
  [/\bspots?\b/, 'Leaf spot often indicates fungal stress. Use copper-based fungicide and avoid overhead irrigation.'],
  [/\bpowdery\b/, 'Powdery mildew control: sulfur spray in early morning and improve airflow between plants.'],
  [/\bblight/, 'For blight, remove affected plant parts. Apply mancozeb or copper oxychloride spray at 7-day intervals.'],
  [/\brust\b/, 'Rust diseases spread in humid conditions. Apply propiconazole and improve plant spacing for air circulation.'],
  [/\bborers?\b/, 'For stem/fruit borers, use pheromone traps for monitoring. Apply neem oil or Bt-based bio-pesticides.'],
  [/\baphids?\b/, 'Aphids can be controlled with neem oil spray or introducing ladybugs. Avoid excessive nitrogen fertilizer.'],
  [/\bmosaic\b/, 'Viral mosaic has no cure. Remove infected plants immediately. Control whitefly vectors with yellow sticky traps.'],
  [/\brot(s|ten|ting)?\b/, 'Root rot needs improved drainage. Apply Trichoderma-based bio-fungicide and avoid waterlogging.'],
  [/\bwilt/, 'Wilting can be due to root rot or water stress. Improve drainage and use a bio-fungicide drench.'],
  [/\byellow/, 'Yellow leaves may indicate nitrogen deficiency. Apply split nitrogen doses and check root health.'],
  [
    /\b(disease|pest|insect|fung|infect|virus|mildew)/,
    'Start with symptom isolation, remove infected leaves, and apply targeted bio-fungicide or pesticide based on observed symptom cluster.'
  ],
  [/\b(kharif|monsoon|rainy season)\b/, KHARIF],
  [/\b(rabi|winter)\b/, RABI],
  [/\b(seasons?|sow|sowing|plant now)\b/, `${KHARIF} ${RABI}`],
  [
    /\b(fertili[sz]er|npk|urea|dap|compost|nitrogen|phosphorus|potash|potassium)/,
    'Use balanced NPK after soil testing. The Fertilizer page suggests a fertilizer, a dosage per acre and organic alternatives.'
  ],
  [
    /\b(water|irrigat|drip)/,
    'Irrigation needs depend on crop type, growth stage, and soil moisture. Drip irrigation is most efficient. Monitor soil moisture at root zone for optimal scheduling.'
  ],
  [
    /\b(price|market|mandi|sell|msp)/,
    'Check e-NAM portal or local APMC mandi for current prices. Consider FPO membership for better negotiation power and direct market access.'
  ],
  [
    /\b(crop|soil|plant|grow)/,
    'The Crops page recommends crops from NPK levels, temperature, humidity, soil pH and rainfall.'
  ]
];

const NO_RULE = 'I have no rule for this question. I know short tips on plant diseases and pests, seasons, fertilizer, irrigation, market prices and choosing a crop.';

export function answerQuestion(question) {
  const words = question.toLowerCase();
  const rule = RULES.find(([pattern]) => pattern.test(words));
  return rule ? rule[1] : NO_RULE;
}

export const savedChats = (store) => store.read('chats', []);

export const chatRoutes = ({ store, now }) => ({
  'POST /chatbot/query': ({ body }) => {
    const question = body.message?.trim();
    if (!question) throw new HttpError(400, 'Type a question first.');
    const answer = answerQuestion(question);
    store.write('chats', [...savedChats(store), { question, answer, createdAt: now().toISOString() }]);
    return { answer, source: 'rules' };
  },

  // Only the browser version has this: the conversation is still there after a reload.
  'GET /chatbot/history': () => ({ chats: savedChats(store) })
});
