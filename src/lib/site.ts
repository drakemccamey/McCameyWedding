export const site = {
  couple: "Amelia & Drake",
  monogram: "A & D",
  weddingDateLabel: "Thursday, December 2, 2027",
  weddingDateISO: "2027-12-02T00:00:00-06:00",
  venue: "Barceló Puerto Vallarta",
  location: "Puerto Vallarta, Mexico",
  weddingEmail: "mccameyxwedding@gmail.com",
  // Confirm Sarah is happy for this address to be guest-facing before launch.
  travelAgentName: "Sarah Lankford",
  travelAgentEmail: "sarah.lankford@cruiseplanners.com",
  funjetUrl: process.env.NEXT_PUBLIC_FUNJET_URL || "",
  travelAgentSubscribeUrl: process.env.NEXT_PUBLIC_TRAVEL_AGENT_SUBSCRIBE_URL || "",
  venmoHandle: process.env.NEXT_PUBLIC_VENMO_HANDLE || "",
};

export const navItems = [
  { href: "/", label: "Home" },
  { href: "/story", label: "Our Story" },
  { href: "/schedule", label: "Schedule" },
  { href: "/travel", label: "Travel & Stay" },
  { href: "/attire", label: "Attire" },
  { href: "/registry", label: "Registry" },
  { href: "/faq", label: "FAQ" },
  { href: "/rsvp", label: "RSVP" },
];

export const funds = [
  {
    slug: "flight-fund",
    name: "Flight Fund",
    description: "Help us get to Puerto Vallarta and start the celebration.",
  },
  {
    slug: "honeymoon-fund",
    name: "Honeymoon Fund",
    description: "For the adventure that begins right after we say “I do.”",
  },
  {
    slug: "newlywed-fund",
    name: "Newlywed Fund",
    description: "A little help building our life together back home.",
  },
  {
    slug: "experiences-excursions",
    name: "Experiences & Excursions",
    description: "Boat days, beautiful views, and memories we will talk about forever.",
  },
];

export const faqs = [
  {
    q: "Where is the wedding?",
    a: "Barceló Puerto Vallarta in Puerto Vallarta, Mexico, on Thursday, December 2, 2027.",
  },
  {
    q: "How do I book my room?",
    a: "Please book through our Funjet group so your stay is connected to the wedding. The booking link and step-by-step instructions will be added to the Travel & Stay page as soon as they are ready.",
  },
  {
    q: "How much is the room deposit?",
    a: "Funjet’s deposit is $50 per person. Final payment is due October 17, 2027.",
  },
  {
    q: "Can I stay fewer than four nights?",
    a: "Yes. Shorter stays, including two-night stays, can be booked individually. Talk with our travel agent, Sarah Lankford, about the option that fits your trip.",
  },
  {
    q: "Do I need a passport?",
    a: "Yes — if you are flying to Mexico, you will need a valid passport book. Please check yours early so there is plenty of time to renew or apply if needed.",
  },
  {
    q: "What should I wear?",
    a: "Black tie, in black. Please wear black, with accent colors saved for small touches like jewelry, a clutch, or a pocket square.",
  },
  {
    q: "Can I bring a plus-one?",
    a: "Plus-ones are by invitation only. If a plus-one was included for you, they will appear when you RSVP.",
  },
  {
    q: "Who do I contact with questions?",
    a: "Email us at mccameyxwedding@gmail.com. For booking help, contact our travel agent, Sarah Lankford.",
  },
];
