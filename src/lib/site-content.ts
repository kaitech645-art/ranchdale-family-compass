// All website text lives here so it can be edited in one place.
// Items marked "placeholder" are sample content waiting for the school's real details.

export const school = {
  name: "Ranchdale Academy",
  tagline: "Where Fluency Meets Excellence",
  location: "Ranchdale area, near Obama, Lusaka",
  phoneDisplay: "+260 972 235 211",
  phoneHref: "tel:+260972235211",
  email: "ranchdalea@gmail.com",
  emailHref: "mailto:ranchdalea@gmail.com",
  whatsappUrl: "https://wa.me/260972235211",
  mapEmbedUrl: "https://www.google.com/maps?q=Obama,+Lusaka,+Zambia&z=14&output=embed",
  mapLinkUrl: "https://www.google.com/maps/search/?api=1&query=Obama%2C+Lusaka%2C+Zambia",
};

export const levelsLine = "Pre-Grade · Lower Primary · Upper Primary";

export const navLinks = [
  { id: "about", label: "About" },
  { id: "academics", label: "What We Offer" },
  { id: "programs", label: "Programs" },
  { id: "admissions", label: "Admissions" },
  { id: "gallery", label: "Gallery" },
  { id: "contact", label: "Contact" },
];

export const about = {
  story:
    "Ranchdale Academy offers Pre-Grade, Lower Primary and Upper Primary education in the Ranchdale area, near Obama, Lusaka — where fluency meets excellence.",
  mission:
    "In partnership with families and the community, our goal is to create relevant learning opportunities for learners both inside and outside the classroom that help them develop the knowledge, confidence, character and critical learning skills necessary to succeed in a technologically advanced world.",
  vision:
    "To nurture independent, confident and creative life-long learners using effective modern teaching approaches in a safe, protective and enabling environment, to prepare them to become productive members of a globalized society.",
  values: [
    { title: "Quality", text: "We set our standards high and do not compromise on the quality of the services we offer." },
    { title: "Team Work", text: "We work together as a team for the collective benefit of Ranchdale Academy." },
    { title: "Respect", text: "We treat each other with utmost respect and dignity." },
    { title: "Innovation", text: "We think outside the box and devise creative approaches to problem solving." },
    { title: "Excellence", text: "We believe in doing our best in all we do and craft confidence through fluency." },
    { title: "Positive Thinking", text: "We endeavour to be courageous even in the face of fear and uncertainty." },
    {
      title: "Integrity",
      text: "We are who we say we are. We work honestly together for the benefit and betterment of our learners, and take accountability and responsibility for our failures and successes.",
    },
  ],
};

export const academics = [
  {
    level: "Pre-Grade Educational Services",
    ages: "Pre-Grade",
    text: "A strong start to your child's learning journey through engaging, play-based activities designed to develop essential early skills.",
  },
  {
    level: "Lower Primary Education",
    ages: "Lower Primary",
    text: "Builds a solid foundation in reading, writing, mathematics and science while encouraging curiosity and imagination. Interactive teaching methods make learning fun, helping children gain confidence, improve problem-solving abilities and develop a lifelong love for knowledge.",
  },
  {
    level: "Upper Primary Education",
    ages: "Upper Primary",
    text: "Advances academic skills, critical thinking and independent learning, preparing students for higher education levels by nurturing leadership, teamwork and analytical abilities, and fostering self-discipline and responsibility.",
  },
];

export const compulsoryPrograms = [
  { icon: "homework", title: "Homework policy" },
  { icon: "ict", title: "ICT programs" },
  { icon: "reading", title: "Comprehensive reading program" },
  { icon: "handwriting", title: "Well-structured handwriting policy" },
] as const;

export const optionalServices = [
  { icon: "lunch", title: "Lunch" },
  { icon: "transport", title: "Transport" },
] as const;

export const admissionSteps = [
  { title: "Enquire", text: "Send us a WhatsApp message or call to ask about places." },
  { title: "Visit", text: "Come and see the school with your child." },
  { title: "Apply", text: "Complete the application with the school office." },
  { title: "Enrol", text: "Confirm your child's place and get ready to start." },
];

export const grades = ["Pre-Grade", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7"];
