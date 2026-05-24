/**
 * Curated sample gig listings representing typical roles seen on global job boards.
 * Not live vacancies — use for browsing UX only; users should verify on employer sites.
 */

export type JobAvailability = "Full-time" | "Part-time" | "Flexible" | "Contract";

export interface BrowseJob {
  id: number;
  title: string;
  company: string;
  location: string;
  country: string;
  region: string;
  category: string;
  payLabel: string;
  availability: JobAvailability;
  postedDaysAgo: number;
  summary: string;
}

const CATEGORIES = [
  "Delivery",
  "Driver",
  "Security",
  "Warehouse",
  "Retail",
  "Hospitality",
  "Cleaning",
  "Construction",
  "Caregiving",
  "Events",
  "Domestic Help",
  "Logistics",
] as const;

const PLACES: { city: string; country: string; region: string }[] = [
  { city: "Bengaluru", country: "India", region: "South Asia" },
  { city: "Mumbai", country: "India", region: "South Asia" },
  { city: "Delhi NCR", country: "India", region: "South Asia" },
  { city: "Hyderabad", country: "India", region: "South Asia" },
  { city: "Chennai", country: "India", region: "South Asia" },
  { city: "Singapore", country: "Singapore", region: "Asia Pacific" },
  { city: "Jakarta", country: "Indonesia", region: "Asia Pacific" },
  { city: "Manila", country: "Philippines", region: "Asia Pacific" },
  { city: "Bangkok", country: "Thailand", region: "Asia Pacific" },
  { city: "Ho Chi Minh City", country: "Vietnam", region: "Asia Pacific" },
  { city: "Tokyo", country: "Japan", region: "Asia Pacific" },
  { city: "Seoul", country: "South Korea", region: "Asia Pacific" },
  { city: "Sydney", country: "Australia", region: "Oceania" },
  { city: "Melbourne", country: "Australia", region: "Oceania" },
  { city: "Auckland", country: "New Zealand", region: "Oceania" },
  { city: "London", country: "United Kingdom", region: "Europe" },
  { city: "Manchester", country: "United Kingdom", region: "Europe" },
  { city: "Berlin", country: "Germany", region: "Europe" },
  { city: "Amsterdam", country: "Netherlands", region: "Europe" },
  { city: "Paris", country: "France", region: "Europe" },
  { city: "Madrid", country: "Spain", region: "Europe" },
  { city: "Warsaw", country: "Poland", region: "Europe" },
  { city: "Dublin", country: "Ireland", region: "Europe" },
  { city: "Toronto", country: "Canada", region: "North America" },
  { city: "Vancouver", country: "Canada", region: "North America" },
  { city: "Montreal", country: "Canada", region: "North America" },
  { city: "New York", country: "United States", region: "North America" },
  { city: "Chicago", country: "United States", region: "North America" },
  { city: "Los Angeles", country: "United States", region: "North America" },
  { city: "Houston", country: "United States", region: "North America" },
  { city: "Phoenix", country: "United States", region: "North America" },
  { city: "Mexico City", country: "Mexico", region: "Latin America" },
  { city: "São Paulo", country: "Brazil", region: "Latin America" },
  { city: "Buenos Aires", country: "Argentina", region: "Latin America" },
  { city: "Bogotá", country: "Colombia", region: "Latin America" },
  { city: "Lagos", country: "Nigeria", region: "Africa" },
  { city: "Nairobi", country: "Kenya", region: "Africa" },
  { city: "Cape Town", country: "South Africa", region: "Africa" },
  { city: "Cairo", country: "Egypt", region: "Africa" },
  { city: "Dubai", country: "UAE", region: "Middle East" },
  { city: "Tel Aviv", country: "Israel", region: "Middle East" },
  { city: "Riyadh", country: "Saudi Arabia", region: "Middle East" },
  { city: "Remote", country: "Worldwide", region: "Remote" },
];

const ROLE_ROWS: { title: string; category: (typeof CATEGORIES)[number]; summary: string }[] = [
  { title: "Last-mile Delivery Partner", category: "Delivery", summary: "Bike or scooter drops in dense urban zones." },
  { title: "Food Courier — Peak Hours", category: "Delivery", summary: "Lunch and dinner rush routes with bonus tiers." },
  { title: "Grocery Pick & Pack", category: "Warehouse", summary: "Fulfillment centre picking with handheld scanner." },
  { title: "Night Shift Security Officer", category: "Security", summary: "Patrols and access control for commercial sites." },
  { title: "Concierge Security — Retail", category: "Security", summary: "Customer-facing loss-prevention and greeting." },
  { title: "Ride-share Driver", category: "Driver", summary: "Flexible hours; vehicle inspection required." },
  { title: "School Van Assistant", category: "Driver", summary: "Support driver with student boarding and safety." },
  { title: "Warehouse Associate", category: "Warehouse", summary: "Inbound/outbound cartons; safety footwear." },
  { title: "Cold-chain Loader", category: "Logistics", summary: "Temperature-controlled dock operations." },
  { title: "Retail Floor Associate", category: "Retail", summary: "Stocking, folding, and checkout backup." },
  { title: "Cashier — Hypermarket", category: "Retail", summary: "POS handling and returns desk." },
  { title: "Hotel Housekeeping", category: "Hospitality", summary: "Turn-down service for mid-scale hotels." },
  { title: "Banquet Server", category: "Events", summary: "Corporate dinners and wedding halls." },
  { title: "Barista — Café Chain", category: "Hospitality", summary: "Espresso bar with rush-hour pacing." },
  { title: "Commercial Cleaner", category: "Cleaning", summary: "Office towers after-hours strip-and-vac." },
  { title: "Residential Deep Clean", category: "Domestic Help", summary: "Two-person crews for move-outs." },
  { title: "Construction Labourer", category: "Construction", summary: "Site prep and material handling." },
  { title: "Electrician’s Mate", category: "Construction", summary: "Cable pulls and conduit assist." },
  { title: "Home Care Aide", category: "Caregiving", summary: "Elder support and mobility assistance." },
  { title: "Childcare Assistant", category: "Caregiving", summary: "After-school programmes and play zones." },
  { title: "Event Steward", category: "Events", summary: "Crowd flow and wristband checks." },
  { title: "Forklift Operator", category: "Warehouse", summary: "Reach truck cert preferred." },
  { title: "Bike Mechanic Helper", category: "Logistics", summary: "Fleet refresh for shared mobility." },
  { title: "Package Sort Hub", category: "Logistics", summary: "Night sorts for express parcels." },
];

const COMPANIES = [
  "Swiggy", "Zomato", "Blinkit", "Dunzo", "Zepto", "Grab", "Foodpanda", "Deliveroo", "DoorDash", "Uber Eats",
  "Amazon Flex", "Flipkart", "BigBasket", "Meesho", "Noon", "Talabat", "Wolt", "Bolt Food", "PedidosYa", "Rappi",
  "Ola", "Uber", "Lyft", "Bolt", "Careem", "Gojek", "Lyko Ops", "Urban Company", "TaskRabbit", "Helpling",
  "ISS Facility", "Sodexo", "Compass Group", "Aramark", "Securitas", "G4S Allied", "Prosegur", "Allied Universal",
  "Adecco", "Randstad", "ManpowerGroup", "Kelly Services", "Robert Half", "Hays", "Indeed Flex", "Syft",
  "Walmart", "Target", "Tesco", "Carrefour", "DMart", "Reliance Retail", "Metro AG", "Lidl Supply",
  "FedEx Ground", "UPS", "DHL", "Blue Dart", "SF Express", "J&T Express", "Rhenus", "CEVA Logistics",
];

const AVAIL: JobAvailability[] = ["Full-time", "Part-time", "Flexible", "Contract"];

function payLabel(region: string, i: number): string {
  const n = 300 + ((i * 47) % 700);
  switch (region) {
    case "South Asia":
      return `₹${n + 150}/day`;
    case "Asia Pacific": {
      const tiers = [
        `${13 + (i % 12)} SGD/hr`,
        `${780 + (n % 420)} MYR/week`,
        `¥${1150 + (n % 900)}/day`,
        `${22 + (i % 8)} AUD/hr`,
      ];
      return tiers[i % tiers.length];
    }
    case "Oceania":
      return `A$${26 + (i % 18)}/hr`;
    case "Europe":
      return `€${11 + (i % 14)}/hr`;
    case "North America":
      return `$${16 + (i % 14)}/hr`;
    case "Latin America":
      return `$${9 + (i % 10)}/hr · LATAM contract tier`;
    case "Africa":
      return `${550 + (n % 450)} USD/month equiv. · onsite`;
    case "Middle East":
      return `${2100 + (n % 1400)} AED/month + overtime`;
    case "Remote":
      return `$${14 + (i % 20)}/hr · remote`;
    default:
      return `Market-rate · disclose on apply`;
  }
}

function buildBrowseJobs(): BrowseJob[] {
  const jobs: BrowseJob[] = [];
  for (let id = 1; id <= 100; id++) {
    const place = PLACES[(id - 1) % PLACES.length];
    const role = ROLE_ROWS[(id - 1) % ROLE_ROWS.length];
    const catOverride = CATEGORIES[(id + role.category.length) % CATEGORIES.length];
    const category = id % 7 === 0 ? catOverride : role.category;
    const titleVariant =
      id % 11 === 0 ? `${role.title} (${place.country})` : role.title;
    jobs.push({
      id,
      title: titleVariant,
      company: COMPANIES[(id * 3 + place.city.length) % COMPANIES.length],
      location: `${place.city}, ${place.country}`,
      country: place.country,
      region: place.region,
      category,
      payLabel: payLabel(place.region, id),
      availability: AVAIL[id % AVAIL.length],
      postedDaysAgo: (id * 5) % 21,
      summary: role.summary,
    });
  }
  return jobs;
}

export const BROWSE_JOBS: BrowseJob[] = buildBrowseJobs();

export const BROWSE_REGIONS = Array.from(new Set(BROWSE_JOBS.map((j) => j.region))).sort();

export const BROWSE_CATEGORIES = Array.from(new Set(BROWSE_JOBS.map((j) => j.category))).sort();
