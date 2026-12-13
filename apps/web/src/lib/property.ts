export const propertyProfile = {
  displayName: "The Golden Bloom Cebu",
  shortName: "The Golden Bloom",
  descriptor: "Cebu · Condo Staycation",
  tagline: "Stay · Relax · Feel at Home",
  logoSrc: "/images/golden-bloom/logo.jpg",
  locationLabel: "Banilad, Mandaue City",
  address: "Unit 1920, 19th Floor, Tower 1, Urban Deca Homes Banilad, A.S. Fortuna, Mandaue City, Cebu",
  timezone: "Asia/Manila",
  currency: "PHP",
  defaultLanguage: "en",
  // TODO(handover): Replace with The Golden Bloom's official contact & social links.
  phoneDisplay: "+63 9XX XXX XXXX",
  phoneHref: "",
  email: "hello@thegoldenbloomcebu.com",
  facebookUrl: "",
  messengerUrl: "",
  // TODO(handover): Replace the QR asset in apps/web/src/assets/deposit-qr.png,
  // update these account details, and set qrReady to true before accepting deposits.
  depositAccount: {
    bankName: "Bank / E-Wallet",
    accountName: "The Golden Bloom Cebu",
    accountEnding: "XXXX",
    qrReady: false,
  },
} as const;

export const galleryImages = [
  { src: "/images/snowaz/hero.jpg", alt: "Warm and cozy The Golden Bloom Cebu living and dining area" },
  { src: "/images/snowaz/detail.jpg", alt: "Gold and dried-flower interior details at The Golden Bloom Cebu" },
  { src: "/images/snowaz/living-room-tv.jpg", alt: "The Golden Bloom living room TV console with warm accent lighting" },
  { src: "/images/snowaz/kitchen-wide.jpg", alt: "Fully equipped The Golden Bloom kitchen with refrigerator and cooking appliances" },
  { src: "/images/snowaz/kitchen-detail.jpg", alt: "The Golden Bloom kitchen cabinetry, countertop, and gold pendant lights" },
  { src: "/images/snowaz/kitchen-updated-wide.jpg", alt: "Updated The Golden Bloom kitchen with refrigerator, appliances, and accent lighting" },
  { src: "/images/snowaz/kitchen-updated-detail.jpg", alt: "Updated The Golden Bloom kitchen cabinetry, countertop, and gold pendant lights" },
  { src: "/images/snowaz/living-room-fireplace.jpg", alt: "The Golden Bloom living room TV console with fireplace display and warm accent lighting" },
  { src: "/images/snowaz/living-room-lounge.jpg", alt: "The Golden Bloom living room lounge with sectional seating and gold wall decor" },
  { src: "/images/snowaz/kitchen-compact.jpg", alt: "Compact The Golden Bloom kitchen with refrigerator, cookware, and countertop appliances" },
  { src: "/images/snowaz/dining-room-gold.jpg", alt: "The Golden Bloom dining area set for four with gold mirrors and modern lighting" },
  { src: "/images/snowaz/bathroom-vanity.jpg", alt: "The Golden Bloom bathroom vanity with illuminated round mirror and decorative plants" },
  { src: "/images/snowaz/bathroom-shower.jpg", alt: "The Golden Bloom bathroom with shower, sink, and illuminated vanity mirror" },
  { src: "/images/snowaz/bedroom-detail.jpg", alt: "The Golden Bloom bedroom dresser with warm lamp and wall art" },
  { src: "/images/snowaz/bedroom-wide.jpg", alt: "The Golden Bloom bedroom with daybed, air conditioner, dresser, and warm lighting" },
  { src: "/images/snowaz/bedroom-window.jpg", alt: "The Golden Bloom bedroom daybed beside a softly lit window and dresser" },
] as const;

export const galleryVideos = [
  { src: "/images/snowaz/dining-room-tour.mp4", label: "Dining room tour" },
  { src: "/images/snowaz/kitchen-dining-tour.mp4", label: "Kitchen and dining walkthrough" },
  { src: "/images/snowaz/extended-kitchen-tour.mp4", label: "Extended kitchen tour" },
  { src: "/images/snowaz/extended-dining-tour.mp4", label: "Extended dining room tour" },
  { src: "/images/snowaz/condo-interior-tour.mp4", label: "The Golden Bloom condo interior tour" },
] as const;

export const amenityHighlights = [
  ["2 BR", "Condo unit"],
  ["Up to 6", "Guest capacity"],
  ["24/7", "Building security"],
  ["Direct", "Owner assistance"],
] as const;

export const stayHighlights = [
  { title: "Two-bedroom comfort", copy: "A fully furnished two-bedroom condo with a living and dining area, coffee-bar corner, and one bathroom." },
  { title: "For families and friends", copy: "Comfortably arranged for family vacations, group trips, and work-from-home stays of up to 6 guests." },
  { title: "Easy direct booking", copy: "View the calendar, choose your preferred dates, and send a request directly to The Golden Bloom." },
] as const;

export const unitAmenities = [
  "Fast Wi-Fi", "32-inch Smart TV with Netflix", "2 air-conditioned bedrooms",
  "2 humidifiers", "Fresh linens, pillows, and blankets", "Towels and basic toiletries",
  "Hot and cold shower", "Spacious living and dining area", "Instagrammable photo corner",
  "Fully equipped kitchen with utensils, cookware, and dining ware", "Microwave oven",
  "Refrigerator", "Rice cooker", "Induction cooker", "Electric kettle",
  "Complimentary drinking water", "Bedroom 1: 1 standard single bunk bed (good for 2 guests)",
  "Bedroom 2: 1 Twin-over-double bunk bed (good for 3 guests)",
] as const;

export const buildingAmenities = [
  "Playground (coming soon)", "Elevator", "Function hall (coming soon)", "24/7 security",
  "Basketball court (coming soon)", "Swimming pool (coming soon)",
  "CCTV surveillance", "Fire exits",
] as const;

export const houseRules = [
  "Quiet hours are from 11:00 PM to 7:00 AM",
  "Commercial photography is allowed",
  "No smoking inside the unit; a penalty applies (see the current house rules rate)",
] as const;

export const checkoutRules = [
  "Gather used towels", "Throw trash away", "Turn things off", "Return keys", "Lock up",
] as const;

export const nearbyPlaces = [
  "Cebu I.T. Park — 3.2 km",
  "Ayala Center Cebu — 4.5 km",
  "SM City Cebu — 5.5 km",
  "Fuente Circle — 4 km",
  "Mactan-Cebu International Airport — 9 km",
  "Nearby beaches — approximately 10–13 km",
] as const;
