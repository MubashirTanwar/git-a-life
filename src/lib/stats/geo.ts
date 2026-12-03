/**
 * Tiny offline location parser for "Local Legend". GitHub `location` is free text,
 * so we only match well-known cities and countries; everything else stays null.
 */
const CITIES: Record<string, [string, string]> = {
  "san francisco": ["San Francisco", "United States"], sf: ["San Francisco", "United States"], "bay area": ["San Francisco", "United States"],
  "new york": ["New York", "United States"], nyc: ["New York", "United States"], seattle: ["Seattle", "United States"], austin: ["Austin", "United States"],
  boston: ["Boston", "United States"], chicago: ["Chicago", "United States"], "los angeles": ["Los Angeles", "United States"],
  toronto: ["Toronto", "Canada"], vancouver: ["Vancouver", "Canada"], montreal: ["Montreal", "Canada"],
  london: ["London", "United Kingdom"], manchester: ["Manchester", "United Kingdom"], dublin: ["Dublin", "Ireland"],
  berlin: ["Berlin", "Germany"], munich: ["Munich", "Germany"], hamburg: ["Hamburg", "Germany"], paris: ["Paris", "France"],
  amsterdam: ["Amsterdam", "Netherlands"], stockholm: ["Stockholm", "Sweden"], helsinki: ["Helsinki", "Finland"], oslo: ["Oslo", "Norway"],
  copenhagen: ["Copenhagen", "Denmark"], zurich: ["Zurich", "Switzerland"], vienna: ["Vienna", "Austria"], prague: ["Prague", "Czechia"],
  warsaw: ["Warsaw", "Poland"], krakow: ["Krakow", "Poland"], madrid: ["Madrid", "Spain"], barcelona: ["Barcelona", "Spain"],
  lisbon: ["Lisbon", "Portugal"], milan: ["Milan", "Italy"], rome: ["Rome", "Italy"], kyiv: ["Kyiv", "Ukraine"], istanbul: ["Istanbul", "Turkey"],
  bangalore: ["Bengaluru", "India"], bengaluru: ["Bengaluru", "India"], mumbai: ["Mumbai", "India"], delhi: ["Delhi", "India"], "new delhi": ["Delhi", "India"],
  hyderabad: ["Hyderabad", "India"], pune: ["Pune", "India"], chennai: ["Chennai", "India"], noida: ["Noida", "India"], gurgaon: ["Gurugram", "India"],
  lahore: ["Lahore", "Pakistan"], karachi: ["Karachi", "Pakistan"], islamabad: ["Islamabad", "Pakistan"], dhaka: ["Dhaka", "Bangladesh"],
  singapore: ["Singapore", "Singapore"], tokyo: ["Tokyo", "Japan"], seoul: ["Seoul", "South Korea"], beijing: ["Beijing", "China"],
  shanghai: ["Shanghai", "China"], shenzhen: ["Shenzhen", "China"], hangzhou: ["Hangzhou", "China"], taipei: ["Taipei", "Taiwan"],
  "hong kong": ["Hong Kong", "Hong Kong"], jakarta: ["Jakarta", "Indonesia"], manila: ["Manila", "Philippines"], "ho chi minh": ["Ho Chi Minh City", "Vietnam"],
  hanoi: ["Hanoi", "Vietnam"], bangkok: ["Bangkok", "Thailand"], sydney: ["Sydney", "Australia"], melbourne: ["Melbourne", "Australia"],
  auckland: ["Auckland", "New Zealand"], "são paulo": ["São Paulo", "Brazil"], "sao paulo": ["São Paulo", "Brazil"], "rio de janeiro": ["Rio de Janeiro", "Brazil"],
  "buenos aires": ["Buenos Aires", "Argentina"], "mexico city": ["Mexico City", "Mexico"], bogota: ["Bogotá", "Colombia"], santiago: ["Santiago", "Chile"],
  lagos: ["Lagos", "Nigeria"], nairobi: ["Nairobi", "Kenya"], cairo: ["Cairo", "Egypt"], "cape town": ["Cape Town", "South Africa"],
  johannesburg: ["Johannesburg", "South Africa"], dubai: ["Dubai", "United Arab Emirates"], "tel aviv": ["Tel Aviv", "Israel"], riyadh: ["Riyadh", "Saudi Arabia"],
};

const COUNTRIES: Record<string, string> = {
  usa: "United States", "united states": "United States", us: "United States", america: "United States", canada: "Canada",
  uk: "United Kingdom", "united kingdom": "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", ireland: "Ireland",
  germany: "Germany", deutschland: "Germany", france: "France", netherlands: "Netherlands", "the netherlands": "Netherlands", spain: "Spain",
  portugal: "Portugal", italy: "Italy", poland: "Poland", sweden: "Sweden", norway: "Norway", finland: "Finland", denmark: "Denmark",
  switzerland: "Switzerland", austria: "Austria", czechia: "Czechia", "czech republic": "Czechia", ukraine: "Ukraine", turkey: "Turkey", türkiye: "Turkey",
  india: "India", pakistan: "Pakistan", bangladesh: "Bangladesh", "sri lanka": "Sri Lanka", nepal: "Nepal", china: "China", japan: "Japan",
  "south korea": "South Korea", korea: "South Korea", taiwan: "Taiwan", singapore: "Singapore", indonesia: "Indonesia", philippines: "Philippines",
  vietnam: "Vietnam", thailand: "Thailand", malaysia: "Malaysia", australia: "Australia", "new zealand": "New Zealand", brazil: "Brazil", brasil: "Brazil",
  argentina: "Argentina", mexico: "Mexico", colombia: "Colombia", chile: "Chile", peru: "Peru", nigeria: "Nigeria", kenya: "Kenya", egypt: "Egypt",
  "south africa": "South Africa", ghana: "Ghana", morocco: "Morocco", uae: "United Arab Emirates", "united arab emirates": "United Arab Emirates",
  israel: "Israel", "saudi arabia": "Saudi Arabia", iran: "Iran", russia: "Russia", belarus: "Belarus", romania: "Romania", greece: "Greece", hungary: "Hungary",
};

export function parseLocation(raw: string | null): { city: string | null; country: string | null } {
  if (!raw) return { city: null, country: null };
  const parts = raw.toLowerCase().split(/[,/|·•\-–]+/).map((p) => p.trim()).filter(Boolean);
  let city: string | null = null;
  let country: string | null = null;
  for (const p of parts) {
    if (!city && CITIES[p]) { [city, country] = CITIES[p]; }
    if (COUNTRIES[p]) country = COUNTRIES[p];
  }
  if (!city && !country) {
    const whole = raw.toLowerCase();
    for (const [k, v] of Object.entries(CITIES)) if (k.length > 3 && whole.includes(k)) { [city, country] = v; break; }
  }
  return { city, country };
}
