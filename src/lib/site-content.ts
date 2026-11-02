// All website text lives here so it can be edited in one place.
// Items marked "placeholder" are sample content waiting for the school's real details.

export const school = {
  name: "Ranchdale Academy",
  tagline: "Where Fluency Meets Excellence",
  location: "Ranchdale area, near Obama, Lusaka, Zambia",
  phoneDisplay: "+260 97 3374422",
  phoneHref: "tel:+260973374422",
  facebookName: "Ranchdale Academy",
  // Placeholder: replace with the school's exact Facebook page link.
  facebookUrl: "https://www.facebook.com/search/top?q=Ranchdale%20Academy",
  mapEmbedUrl: "https://www.google.com/maps?q=Obama,+Lusaka,+Zambia&z=14&output=embed",
  mapLinkUrl: "https://www.google.com/maps/search/?api=1&query=Obama%2C+Lusaka%2C+Zambia",
};

export const navLinks = [
  { id: "about", label: "About" },
  { id: "academics", label: "Academics" },
  { id: "why", label: "Why Us" },
  { id: "admissions", label: "Admissions" },
  { id: "fees", label: "Fees" },
  { id: "gallery", label: "Gallery" },
  { id: "news", label: "News" },
  { id: "contact", label: "Contact" },
];

export const about = {
  story:
    "Ranchdale Academy was founded by educators and parents who believed every child in our community deserves a school that feels like a second home. From our classrooms in the Ranchdale area of Lusaka, we combine strong foundations in literacy and numeracy with a warm, disciplined environment where children learn to speak up, think clearly and dream big.",
  mission:
    "To nurture confident, fluent and well-rounded learners through quality teaching, strong values and close partnership with families.",
  vision:
    "To be the leading school in our community, known for raising articulate, capable young people ready to excel anywhere in the world.",
  values: [
    { title: "Excellence", text: "We aim high in everything we do." },
    { title: "Integrity", text: "Honesty and respect guide our choices." },
    { title: "Fluency", text: "Clear communication opens every door." },
    { title: "Care", text: "Every child is known, safe and valued." },
  ],
};

export const academics = [
  {
    level: "Pre-school",
    ages: "Ages 3 – 5",
    text: "Play-based learning that builds early language, phonics, numbers and social confidence in a gentle, joyful setting.",
  },
  {
    level: "Primary",
    ages: "Grades 1 – 7",
    text: "A strong Zambian curriculum foundation with extra focus on reading, spoken English, mathematics and science.",
  },
  {
    level: "Secondary",
    ages: "Grades 8 – 12",
    text: "Focused preparation for national examinations, with mentoring, career guidance and leadership opportunities.",
  },
];

export const whyUs = [
  { icon: "teachers", title: "Qualified teachers", text: "Trained, caring teachers who know every learner by name." },
  { icon: "class", title: "Small class sizes", text: "More attention for each child and faster progress." },
  { icon: "facilities", title: "Modern facilities", text: "Bright classrooms, learning displays and technology studies." },
  { icon: "safe", title: "Safe environment", text: "A secure, supervised campus where children feel at home." },
  { icon: "fluency", title: "Strong English fluency", text: "Daily reading, speaking and debate build real confidence." },
  { icon: "extra", title: "Extracurriculars", text: "Sports, music, clubs and events that grow the whole child." },
] as const;

export const admissionSteps = [
  { title: "Enquire", text: "Send us a WhatsApp message or call to ask about places and fees." },
  { title: "Visit", text: "Book a school tour and meet our teachers with your child." },
  { title: "Apply", text: "Complete the application form and share your child's last report." },
  { title: "Enrol", text: "Pay the registration fee, collect the uniform list and get ready to start." },
];

export const grades = [
  "Baby Class",
  "Middle Class",
  "Reception",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

// Placeholder fees, in Zambian Kwacha (K) per term.
export const fees = [
  { level: "Pre-school (Baby – Reception)", tuition: "K 3,500", registration: "K 500" },
  { level: "Lower Primary (Grades 1 – 4)", tuition: "K 4,200", registration: "K 500" },
  { level: "Upper Primary (Grades 5 – 7)", tuition: "K 4,800", registration: "K 500" },
  { level: "Secondary (Grades 8 – 12)", tuition: "K 5,500", registration: "K 750" },
];

// Placeholder term dates.
export const terms = [
  { term: "Term 1", dates: "13 Jan – 11 Apr 2027" },
  { term: "Term 2", dates: "5 May – 8 Aug 2027" },
  { term: "Term 3", dates: "1 Sep – 5 Dec 2027" },
];

export const news = [
  {
    tag: "Admissions",
    date: "November 2026",
    title: "Admissions now open for 2027",
    text: "Places are available from Baby Class to Grade 12. Enquire early to secure a spot for your child.",
    highlight: true,
  },
  {
    tag: "Event",
    date: "28 November 2026",
    title: "Open Day & school tour",
    text: "Families are welcome to visit our classrooms, meet teachers and see a day at Ranchdale.",
    highlight: false,
  },
  {
    tag: "Achievement",
    date: "October 2026",
    title: "Public speaking showcase",
    text: "Our learners shone at the end-of-term speaking showcase — fluency in action!",
    highlight: false,
  },
];

// Placeholder testimonials.
export const testimonials = [
  {
    quote:
      "My daughter used to be very shy. After one year at Ranchdale she reads aloud at home and even leads prayers at assembly.",
    name: "Mrs. Mwansa",
    role: "Parent, Grade 3",
  },
  {
    quote:
      "The teachers really care. They call when something is wrong and celebrate every small win with us.",
    name: "Mr. Phiri",
    role: "Parent, Reception",
  },
  {
    quote:
      "Small classes made the difference. My son's English and maths have improved so much this year.",
    name: "Mrs. Tembo",
    role: "Parent, Grade 6",
  },
];
