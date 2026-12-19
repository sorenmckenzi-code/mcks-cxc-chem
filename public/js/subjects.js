// Subjects on the hub. Chemistry has full built-in lessons; the others start with a topic list that
// teachers fill with their own lessons, past-paper questions and Prof. Atom's help.
// Topic lists follow the main sections of the CSEC syllabuses (short names, not official wording).
const T = (prefix, list) => list.map((title, i) => ({ id: `${prefix}${String(i + 1).padStart(2, "0")}`, n: i + 1, title: title[0], unit: title[1] }));

const CHEM_TOPICS = [
  ["C01", "States of Matter", "Principles"], ["C02", "Atomic Structure", "Principles"], ["C03", "Relative Masses of Atoms and Molecules", "Principles"],
  ["C04", "Elements, Compounds and Equations", "Principles"], ["C05", "The Mole Concept", "Principles"], ["C06", "Solutions and Volumetric Analysis", "Principles"],
  ["C07", "Chemical Bonding", "Principles"], ["C08", "Mixtures and Separations", "Principles"], ["C09", "The Periodic Table", "Principles"],
  ["C10", "Acids, Bases and Salts", "Principles"], ["C11", "Redox Reactions", "Principles"], ["C12", "Electrochemistry", "Principles"],
  ["C13", "Energy Changes (Enthalpy)", "Principles"], ["C14", "Rates of Reaction", "Principles"],
  ["C15", "Hydrocarbons: Alkanes and Alkenes", "Organic"], ["C16", "Alcohols, Acids and Esters", "Organic"], ["C17", "Crude Oil and Fuels", "Organic"],
  ["C18", "Polymers and Large Molecules", "Organic"],
  ["C19", "Metals and Their Reactivity", "Inorganic"], ["C20", "Extraction and Uses of Metals", "Inorganic"], ["C21", "Qualitative Analysis", "Inorganic"],
  ["C22", "Non-metals", "Inorganic"],
  ["C23", "Conservation of Materials in the Environment", "Everyday chemistry"], ["C24", "The Chemistry of Cooking", "Everyday chemistry"],
  ["C25", "Food Preservation", "Everyday chemistry"], ["C26", "Pollution and Water", "Everyday chemistry"], ["C27", "Cleaning Agents", "Everyday chemistry"],
  ["C28", "Chemistry in the Home: Glass, Clay, Cement and Fibres", "Everyday chemistry"], ["C29", "The Chemistry of Gardening", "Everyday chemistry"],
].map(([id, title, unit], i) => ({ id, n: i + 1, title, unit }));

export const SUBJECTS = [
  { id: "chemistry", name: "Chemistry", tag: "CSEC Chemistry", color: "#0d5c63", builtIn: true, lab: true, bank: true,
    blurb: "Atoms, bonding, the mole, acids, organic chemistry and chemistry in everyday life.", prefix: "C", topics: CHEM_TOPICS },
  { id: "biology", name: "Biology", tag: "CSEC Biology", color: "#2f7d32", prefix: "BIO",
    blurb: "Cells, ecology, life processes, disease, genetics and reproduction.",
    topics: T("BIO", [["Living organisms and classification", "Living organisms in the environment"], ["Ecosystems, food chains and energy flow", "Living organisms in the environment"],
      ["Nutrient cycles and human impact", "Living organisms in the environment"], ["Cells and cell structure", "Life processes"], ["Diffusion, osmosis and active transport", "Life processes"],
      ["Nutrition: photosynthesis and digestion", "Life processes"], ["Respiration and gaseous exchange", "Life processes"], ["Transport in plants and animals", "Life processes"],
      ["Excretion and osmoregulation", "Life processes"], ["Movement and support", "Life processes"], ["Irritability, sense organs and the nervous system", "Life processes"],
      ["Growth", "Life processes"], ["Reproduction in plants and humans", "Life processes"], ["Disease and health", "Disease"], ["Cell division: mitosis and meiosis", "Continuity and variation"],
      ["Genetics and inheritance", "Continuity and variation"], ["Variation and natural selection", "Continuity and variation"], ["Genetic engineering", "Continuity and variation"]]) },
  { id: "agriculture", name: "Agricultural Science", tag: "CSEC Agricultural Science", color: "#7a5c1e", prefix: "AGR",
    blurb: "Soils, crops, livestock, farm business and sustainable farming in the Caribbean.",
    topics: T("AGR", [["Agriculture in the Caribbean", "General agriculture"], ["Farm economics, records and marketing", "General agriculture"], ["Soil science", "Crop production"],
      ["Plant propagation", "Crop production"], ["Pests, diseases and weed control", "Crop production"], ["Vegetable and field crops", "Crop production"], ["Tree crops and orchards", "Crop production"],
      ["Irrigation and drainage", "Crop production"], ["Livestock management", "Animal production"], ["Poultry production", "Animal production"], ["Pig production", "Animal production"],
      ["Cattle, goats and sheep", "Animal production"], ["Animal health and nutrition", "Animal production"], ["Farm tools and mechanisation", "General agriculture"],
      ["Agro-processing and food preservation", "General agriculture"], ["Fisheries and aquaculture", "Animal production"], ["Sustainable agriculture and the environment", "General agriculture"]]) },
  { id: "hsb", name: "Human & Social Biology", tag: "CSEC Human & Social Biology", color: "#b0445c", prefix: "HSB",
    blurb: "The human body, health, disease, drugs, sanitation and the environment.",
    topics: T("HSB", [["Living organisms and the environment", "Living organisms and the environment"], ["Cells and tissues", "Life processes"], ["Food and nutrition", "Life processes"],
      ["Digestion", "Life processes"], ["Respiration and breathing", "Life processes"], ["Blood and circulation", "Life processes"], ["Skeleton and movement", "Life processes"],
      ["Excretion and the skin", "Life processes"], ["Nervous system and sense organs", "Life processes"], ["Hormones and the endocrine system", "Life processes"],
      ["Reproduction and birth control", "Heredity and variation"], ["Heredity and variation", "Heredity and variation"], ["Disease, health and immunity", "Disease and its impact"],
      ["Drugs and substance abuse", "Disease and its impact"], ["Water, sanitation and waste", "The impact of human activities"], ["Pests and vectors", "The impact of human activities"],
      ["Pollution and environmental health", "The impact of human activities"]]) },
  { id: "physics", name: "Physics", tag: "CSEC Physics", color: "#1d4ed8", prefix: "PHY",
    blurb: "Forces, motion, energy, heat, waves, light, electricity, magnetism and the atom.",
    topics: T("PHY", [["Measurement, units and graphs", "Mechanics"], ["Forces and turning effects", "Mechanics"], ["Motion and Newton's laws", "Mechanics"], ["Energy, work and power", "Mechanics"],
      ["Pressure and floating", "Mechanics"], ["Thermal physics and the kinetic theory", "Thermal physics"], ["Heat transfer", "Thermal physics"], ["Waves and sound", "Waves and optics"],
      ["Light: reflection and refraction", "Waves and optics"], ["Lenses and the electromagnetic spectrum", "Waves and optics"], ["Electrostatics", "Electricity and magnetism"],
      ["Current electricity and circuits", "Electricity and magnetism"], ["Electricity in the home", "Electricity and magnetism"], ["Electronics and logic gates", "Electricity and magnetism"],
      ["Magnetism and electromagnetism", "Electricity and magnetism"], ["Electromagnetic induction and transformers", "Electricity and magnetism"], ["Radioactivity and the atom", "The physics of the atom"]]) },
  { id: "integrated-science", name: "Integrated Science", tag: "CSEC Integrated Science", color: "#6d28d9", prefix: "INT",
    blurb: "The body, the home and workplace, and the Earth's place in the universe.",
    topics: T("INT", [["Matter and the scientific method", "Organisms and life processes"], ["Cells and living organisms", "Organisms and life processes"],
      ["Photosynthesis and food chains", "Organisms and life processes"], ["Nutrition and digestion", "Organisms and life processes"], ["Respiration and air", "Organisms and life processes"],
      ["Circulation and transport", "Organisms and life processes"], ["Reproduction and growth", "Organisms and life processes"], ["Health, disease and drugs", "Organisms and life processes"],
      ["Sense organs and coordination", "Organisms and life processes"], ["Temperature control and ventilation", "The home and workplace"], ["Water and sanitation", "The home and workplace"],
      ["Electricity and energy in the home", "The home and workplace"], ["Machines and movement", "The home and workplace"], ["Acids, bases and household chemicals", "The home and workplace"],
      ["Metals, non-metals and corrosion", "The home and workplace"], ["Soils", "The Earth's place in the universe"], ["The Earth, weather and natural hazards", "The Earth's place in the universe"],
      ["The universe and space", "The Earth's place in the universe"]]) },
  { id: "environmental-science", name: "Environmental Science", tag: "Environmental Science", color: "#0f766e", prefix: "ENV",
    blurb: "Ecosystems, natural resources, pollution, climate change and sustainable living.",
    topics: T("ENV", [["Ecosystems and ecology", "The natural world"], ["Biodiversity and conservation", "The natural world"], ["Population dynamics", "The natural world"],
      ["Natural resources", "Resources"], ["Water resources", "Resources"], ["Soil and land use", "Resources"], ["Energy resources", "Resources"], ["Agriculture and food security", "Resources"],
      ["Air, water and land pollution", "Environmental issues"], ["Climate change", "Environmental issues"], ["Natural hazards and disaster management", "Environmental issues"],
      ["Waste management", "Environmental issues"], ["Sustainable development", "Managing the environment"], ["Environmental law and policy", "Managing the environment"]]) },
];
export const SUBJECT = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
export const subjectOf = (x) => SUBJECT[x] || SUBJECT.chemistry;
export const subjectImage = (id) => `img/subject-${id}.jpg`; // made in Google Flow
export const topicsFor = (id) => subjectOf(id).topics || [];
export const TOPIC_INDEX = Object.fromEntries(SUBJECTS.flatMap(s => (s.topics || []).map(t => [t.id, { ...t, subject: s.id }])));
