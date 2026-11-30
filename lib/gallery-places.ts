// Countries and places offered in the Travel gallery forms. Staff can always
// type a new one ("Other"); places already used in the gallery are added too.
export const GALLERY_PLACES: Record<string, string[]> = {
  "Sri Lanka": ["Colombo", "Kandy", "Sigiriya", "Ella", "Nuwara Eliya", "Galle", "Mirissa", "Bentota", "Yala", "Trincomalee", "Anuradhapura", "Polonnaruwa", "Dambulla", "Arugam Bay", "Jaffna"],
  Cambodia: [
    "Phnom Penh",
    "Royal Palace, Phnom Penh",
    "Silver Pagoda, Phnom Penh",
    "Wat Phnom, Phnom Penh",
    "Wat Ounalom, Phnom Penh",
    "Siem Reap",
    "Angkor Wat",
    "Angkor Thom",
    "Bayon Temple",
    "Ta Prohm",
    "Ta Keo",
    "Banteay Kdei",
    "Banteay Srei",
    "Pub Street, Siem Reap",
    "Tonle Sap Lake",
    "Kampot",
    "Kep",
    "Sihanoukville",
    "Koh Rong",
  ],
  Thailand: ["Bangkok", "Phuket", "Pattaya", "Chiang Mai", "Krabi", "Koh Samui", "Ayutthaya"],
  Vietnam: ["Hanoi", "Ha Long Bay", "Ho Chi Minh City", "Hoi An", "Da Nang", "Hue"],
  Malaysia: ["Kuala Lumpur", "Penang", "Langkawi", "Malacca", "Genting Highlands"],
  Singapore: ["Marina Bay", "Sentosa", "Gardens by the Bay", "Chinatown", "Orchard Road"],
  Indonesia: ["Bali", "Jakarta", "Yogyakarta", "Lombok"],
  Maldives: ["Malé", "Maafushi", "Resort island"],
  India: ["Delhi", "Agra - Taj Mahal", "Jaipur", "Mumbai", "Goa", "Kerala", "Chennai", "Varanasi"],
  Nepal: ["Kathmandu", "Pokhara", "Chitwan"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah", "Burj Khalifa", "Desert safari"],
  Qatar: ["Doha"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Makkah", "Madinah"],
  Oman: ["Muscat", "Salalah", "Nizwa"],
  Kuwait: ["Kuwait City"],
  Japan: ["Tokyo", "Kyoto", "Osaka", "Mount Fuji", "Hokkaido"],
  "South Korea": ["Seoul", "Busan", "Jeju Island"],
  China: ["Beijing", "Shanghai", "Great Wall"],
  Australia: ["Sydney", "Melbourne", "Gold Coast", "Perth"],
  "United Kingdom": ["London", "Edinburgh", "Manchester"],
  France: ["Paris", "Nice"],
  Italy: ["Rome", "Venice", "Milan", "Florence"],
  Switzerland: ["Zurich", "Interlaken", "Lucerne"],
  Turkey: ["Istanbul", "Cappadocia", "Antalya"],
  "United States": ["New York", "Las Vegas", "Los Angeles", "Orlando"],
};

export const GALLERY_COUNTRIES = Object.keys(GALLERY_PLACES);

// which website section a photo belongs to (API: GalleryAlbum)
export const GALLERY_ALBUMS: [string, string][] = [
  ["TRIPS", "Customer trips (gallery)"],
  ["STAFF_TRIP", "Staff trip abroad (yearly staff benefit)"],
  ["COMPANY_VISIT", "Company visit (directors' business visits)"],
];

// The list for one country, with places already used in the gallery added
export function placesFor(country: string, used: { country: string | null; place: string | null }[] = []) {
  const known = GALLERY_PLACES[country] ?? [];
  const extra = used
    .filter((row) => row.country?.toLowerCase() == country.toLowerCase() && row.place)
    .map((row) => row.place as string);
  return [...new Set([...known, ...extra])];
}

// Trip years offered in the gallery forms (newest first)
export function tripYears() {
  const current = new Date().getFullYear();
  return Array.from({ length: 15 }, (_, index) => String(current - index));
}
