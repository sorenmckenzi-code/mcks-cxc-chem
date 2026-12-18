// Lessons 1–10 (written fresh for MCKS CXC Chem, following the CSEC syllabus).
// Section fields: h heading, t explanation, like everyday comparison, ex worked example, tip memory trick / exam tip, dia diagram ids.
export const LESSONS_A = [
{
  id: "C01", n: 1, title: "States of Matter", unit: "Principles",
  hook: "Why can you smell curry chicken from the next room?",
  demos: ["particles"],
  words: "solid liquid gas particle theory diffusion osmosis melting boiling freezing condensation evaporation sublimation kinetic",
  sections: [
    { h: "Everything is made of tiny particles",
      t: "All matter — your desk, the air, water — is made of **particles** (atoms, molecules or ions) that are far too small to see. These particles are **always moving**. The hotter something is, the faster its particles move.",
      like: "Think of a school yard: at 7 a.m. students are standing still in lines (solid). At lunch they wander around in groups (liquid). After the bell on Friday they run everywhere (gas)!",
      dia: ["particles:solid", "particles:liquid", "particles:gas"] },
    { h: "Solids, liquids and gases",
      t: "**Solid:** particles packed tightly in a regular pattern; they only vibrate. Fixed shape and fixed volume.\n**Liquid:** particles close together but can slide past each other. Fixed volume, but takes the shape of its container.\n**Gas:** particles far apart, moving fast in all directions. No fixed shape or volume — easy to compress.",
      tip: "Exam answers about states must mention three things: **arrangement**, **movement** and **forces of attraction** between the particles." },
    { h: "Evidence for particles: diffusion",
      t: "**Diffusion** is the movement of particles from a region of **high concentration** to a region of **low concentration** until they are evenly spread. Smells spreading across a room and a drop of food colouring spreading in water are diffusion.\nGases diffuse faster than liquids. **Lighter** particles diffuse faster than heavy ones, and diffusion is faster when it is **hotter**.",
      like: "Open a bag of hot fried dumplings at the front of the class — a few seconds later the back row can smell them. The smell particles spread out by themselves.",
      ex: "Ammonia (Mr = 17) and hydrogen chloride (Mr = 36.5) are released at opposite ends of a glass tube. A white ring of ammonium chloride forms **closer to the HCl end** because the lighter ammonia particles travel faster." },
    { h: "Osmosis",
      t: "**Osmosis** is the movement of **water** molecules through a **partially permeable membrane** from a dilute solution (lots of water) to a more concentrated solution (less water).",
      like: "Salt a slice of cucumber or put sugar on fruit: water comes out of the cells, so the fruit gets soft and juicy. Raisins put into water swell up because water moves in.",
      tip: "Osmosis is only about **water** moving, and it always needs a **membrane**. Diffusion can be any particle and needs no membrane." },
    { h: "Changing state",
      t: "**Melting** (solid → liquid) and **boiling** (liquid → gas) need heat energy to overcome the forces between particles.\n**Freezing** and **condensation** give out heat.\n**Evaporation** happens at the surface at any temperature, but **boiling** happens all through the liquid at one fixed temperature.\n**Sublimation**: a solid turns straight into a gas (e.g. iodine, dry ice, naphthalene/moth balls).",
      dia: ["heating-curve"],
      tip: "On a heating curve the line is **flat** while the state is changing — the heat is being used to break forces, not to raise the temperature." },
    { h: "Pure or not?",
      t: "A **pure** substance melts and boils at **sharp, fixed** temperatures (pure water boils at 100 °C at sea level). **Impurities** lower the melting point and raise the boiling point, and make them happen over a range of temperatures.",
      ex: "Salt water boils above 100 °C. That is why sea water takes slightly longer to boil than tap water." }
  ],
  quiz: [
    { q: "In which state are the particles far apart and moving quickly in all directions?", o: ["Solid", "Liquid", "Gas", "All of them"], a: 2, why: "Gas particles are far apart with very weak forces between them, so they move fast and randomly." },
    { q: "Which change is sublimation?", o: ["Ice → water", "Iodine solid → iodine vapour", "Steam → water", "Water → ice"], a: 1, why: "Sublimation is solid turning straight into gas without becoming a liquid first." },
    { q: "Why is the line flat on a heating curve while ice melts?", o: ["The heater is switched off", "Heat is used to overcome forces between particles", "The particles stop moving", "The ice is impure"], a: 1, why: "The energy breaks the forces holding the particles in place, so the temperature stays the same until all the solid has melted." },
    { q: "A raisin left in water swells up. This is caused by…", o: ["Diffusion of sugar", "Osmosis", "Evaporation", "Sublimation"], a: 1, why: "Water moves into the raisin through its partially permeable skin — that is osmosis." }
  ]
},
{
  id: "C02", n: 2, title: "Atomic Structure", unit: "Principles",
  hook: "If an atom were the size of Sabina Park, its nucleus would be a marble on the pitch.",
  demos: ["atom"],
  words: "atom proton neutron electron nucleus shell atomic number mass number isotope ion electron configuration arrangement",
  sections: [
    { h: "Inside an atom",
      t: "An atom has a tiny, heavy centre called the **nucleus**, which holds **protons** (positive) and **neutrons** (no charge). Around the nucleus, **electrons** (negative) move in **shells** (energy levels).\nAn atom has the **same number of protons and electrons**, so overall it is **neutral**.",
      dia: ["particle-table", "atom:3"] },
    { h: "Atomic number and mass number",
      t: "**Atomic (proton) number, Z** = number of protons. It tells you which element it is.\n**Mass (nucleon) number, A** = protons + neutrons.\nSo **neutrons = A − Z**.",
      ex: "Sodium is written ²³₁₁Na.\nProtons = 11, electrons = 11, neutrons = 23 − 11 = **12**.",
      tip: "The **bigger** number on the symbol is always the **mass** number." },
    { h: "Electron arrangement",
      t: "Electrons fill shells from the inside out. For the first 20 elements: **1st shell holds 2, 2nd holds 8, 3rd holds 8**, then the 4th shell starts.\nWrite it like **2,8,1** for sodium (11 electrons).\nThe electrons in the **outer shell** decide how an element reacts — and the number of outer electrons = its **group number**. The number of shells = its **period**.",
      like: "Think of a bus: the 2 front seats fill first, then the next row of 8, then the next 8. Nobody sits in the back until the front is full.",
      ex: "Chlorine, Z = 17 → 2,8,7 → Group VII, Period 3.\nCalcium, Z = 20 → 2,8,8,2 → Group II, Period 4.",
      dia: ["atom:11", "atom:17"] },
    { h: "Isotopes",
      t: "**Isotopes** are atoms of the **same element** (same number of protons) with **different numbers of neutrons**, so different mass numbers. They have the **same chemical properties** because they have the same electrons.\nExamples: carbon-12 and carbon-14; chlorine-35 and chlorine-37.\n**Uses of radioisotopes:** carbon-14 dating of old objects, cobalt-60 to treat cancer, iodine-131 to check the thyroid, tracers to find leaks in pipes, and in nuclear power.",
      like: "Isotopes are like twins wearing different-sized backpacks — same person (element), just a different mass." },
    { h: "Ions",
      t: "Atoms want a **full outer shell**. **Metals** lose their few outer electrons to form **positive ions** (cations), e.g. Na → Na⁺. **Non-metals** gain electrons to form **negative ions** (anions), e.g. Cl → Cl⁻.\nAtoms with 1–3 outer electrons tend to form **ionic** bonds with non-metals; atoms with 4–7 outer electrons tend to **share** electrons (covalent bonds) with other non-metals.",
      ex: "Magnesium 2,8,2 loses 2 electrons → Mg²⁺ (2,8).\nOxygen 2,6 gains 2 electrons → O²⁻ (2,8).",
      tip: "Lose electrons → **positive**. Gain electrons → **negative**. (Electrons are negative, so losing them leaves you more positive.)" }
  ],
  quiz: [
    { q: "An atom has 13 protons and 14 neutrons. What is its mass number?", o: ["13", "14", "27", "1"], a: 2, why: "Mass number = protons + neutrons = 13 + 14 = 27." },
    { q: "What is the electron arrangement of potassium (Z = 19)?", o: ["2,8,9", "2,8,8,1", "2,9,8", "8,8,2,1"], a: 1, why: "Fill 2, then 8, then 8 → that is 18, so the 19th electron goes into the 4th shell: 2,8,8,1." },
    { q: "Isotopes of an element have different numbers of…", o: ["protons", "electrons", "neutrons", "shells"], a: 2, why: "Isotopes are the same element (same protons) with different neutrons." },
    { q: "A sulfur atom (2,8,6) becomes an ion. Which ion?", o: ["S²⁺", "S²⁻", "S⁶⁺", "S⁻"], a: 1, why: "It gains 2 electrons to get a full shell (2,8,8), so it becomes S²⁻." }
  ]
},
{
  id: "C03", n: 3, title: "Relative Masses of Atoms and Molecules", unit: "Principles",
  hook: "Atoms are too small to weigh one at a time — so chemists compare them instead.",
  demos: ["mole"],
  words: "relative atomic mass Ar relative molecular mass Mr relative formula mass percentage composition yield purity carbon-12",
  sections: [
    { h: "Relative atomic mass (Ar)",
      t: "**Relative atomic mass (Ar)** is the average mass of an atom of an element compared with **one-twelfth of the mass of a carbon-12 atom**.\nIt has **no units** because it is a comparison. It is an average of all the isotopes, so it may not be a whole number (chlorine is 35.5).",
      like: "If you don't have a scale, you can still say a mango is \"about 3 limes heavy\". Ar does the same thing — it compares atoms with carbon-12." },
    { h: "Relative molecular / formula mass (Mr)",
      t: "Add up the Ar of every atom in the formula.\n**Relative molecular mass** is used for molecules (H₂O, CO₂). **Relative formula mass** is used for ionic compounds (NaCl, CaCO₃) — you work it out the same way.",
      ex: "Mr of CaCO₃ = 40 + 12 + (3 × 16) = **100**\nMr of H₂SO₄ = (2 × 1) + 32 + (4 × 16) = **98**\nMr of Ca(OH)₂ = 40 + 2 × (16 + 1) = **74**",
      tip: "A number outside brackets multiplies **everything inside** the brackets." },
    { h: "Percentage composition",
      t: "% of an element = (total Ar of that element in the formula ÷ Mr) × 100",
      ex: "% nitrogen in ammonium nitrate, NH₄NO₃ (Mr = 80):\nN atoms: 2 × 14 = 28\n% N = 28 ÷ 80 × 100 = **35%**" },
    { h: "Percentage yield and purity",
      t: "**% yield** = (actual mass you got ÷ theoretical mass you should get) × 100. Yield is less than 100% because some product is lost when filtering, transferring or if the reaction doesn't finish.\n**% purity** = (mass of pure substance ÷ mass of the whole sample) × 100.",
      ex: "A student should make 20 g of salt but gets 16 g.\n% yield = 16 ÷ 20 × 100 = **80%**" }
  ],
  quiz: [
    { q: "What is the Mr of CO₂? (C = 12, O = 16)", o: ["28", "44", "40", "32"], a: 1, why: "12 + 2 × 16 = 44." },
    { q: "Relative atomic mass is measured against…", o: ["hydrogen-1", "1/12 of carbon-12", "oxygen-16", "1 gram"], a: 1, why: "The standard is one-twelfth the mass of a carbon-12 atom." },
    { q: "What is the % of carbon in CH₄? (C = 12, H = 1)", o: ["12%", "25%", "75%", "80%"], a: 2, why: "Mr = 16. 12 ÷ 16 × 100 = 75%." },
    { q: "Expected yield 50 g, actual 40 g. % yield?", o: ["125%", "90%", "80%", "40%"], a: 2, why: "40 ÷ 50 × 100 = 80%." }
  ]
},
{
  id: "C04", n: 4, title: "Elements, Compounds and Equations", unit: "Principles",
  hook: "Sodium explodes in water and chlorine is a poison gas — together they make the salt on your fried fish.",
  demos: ["formula"],
  words: "element compound mixture metal non-metal formula valency radical balancing equations state symbols",
  sections: [
    { h: "Elements and compounds",
      t: "An **element** is a substance made of only **one kind of atom**; it cannot be broken down into anything simpler by chemical means (e.g. iron, oxygen).\nA **compound** is two or more elements **chemically joined** in a fixed ratio (e.g. water H₂O, salt NaCl). A compound has **different properties** from the elements it is made of.",
      like: "Elements are like single ingredients (flour, sugar, egg). A compound is the baked cake — you can't just pick the egg back out." },
    { h: "Valency and writing formulae",
      t: "**Valency** is the combining power of an atom or group — usually the charge on its ion.\nCommon ones: Na⁺ K⁺ H⁺ NH₄⁺ (1); Mg²⁺ Ca²⁺ Cu²⁺ Zn²⁺ Fe²⁺ (2); Al³⁺ Fe³⁺ (3); Cl⁻ OH⁻ NO₃⁻ HCO₃⁻ (1); O²⁻ SO₄²⁻ CO₃²⁻ (2); PO₄³⁻ N³⁻ (3).\n**Swap-and-drop (criss-cross):** write the two ions, swap their valencies to the bottom, then simplify.",
      ex: "Aluminium oxide: Al³⁺ and O²⁻ → swap → Al₂O₃\nCalcium hydroxide: Ca²⁺ and OH⁻ → Ca(OH)₂ (brackets around the group!)\nMagnesium oxide: Mg²⁺ O²⁻ → Mg₂O₂ → simplify → **MgO**",
      tip: "Use brackets only when you need **more than one** of a group like OH, NO₃ or SO₄." },
    { h: "Balancing equations",
      t: "Atoms are not created or destroyed, so both sides must have the **same number of each atom**.\n1. Write the correct formulae (never change them!).\n2. Count atoms on each side.\n3. Put **big numbers in front** to balance. Leave H and O till last.",
      ex: "Magnesium burns in oxygen:\nMg + O₂ → MgO  (2 O on left, 1 on right)\n2Mg + O₂ → 2MgO  ✓",
      like: "It's like a fair trade at the market — whatever you bring to the stall must be the same as what leaves it, just rearranged." },
    { h: "State symbols",
      t: "(s) solid, (l) liquid, (g) gas, **(aq) aqueous** = dissolved in water.",
      ex: "Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)" }
  ],
  quiz: [
    { q: "What is the formula of aluminium sulfate?", o: ["AlSO₄", "Al₂SO₄", "Al₂(SO₄)₃", "Al₃(SO₄)₂"], a: 2, why: "Al³⁺ and SO₄²⁻ → swap the charges → Al₂(SO₄)₃." },
    { q: "Which is a compound?", o: ["Oxygen", "Iron", "Carbon dioxide", "Air"], a: 2, why: "CO₂ is carbon and oxygen chemically joined. Air is a mixture." },
    { q: "Balance: _H₂ + O₂ → _H₂O", o: ["1, 1", "2, 2", "2, 1", "1, 2"], a: 1, why: "2H₂ + O₂ → 2H₂O gives 4 H and 2 O on each side." },
    { q: "The state symbol (aq) means…", o: ["a gas", "a liquid", "dissolved in water", "a solid"], a: 2, why: "Aqueous means dissolved in water." }
  ]
},
{
  id: "C05", n: 5, title: "The Mole Concept", unit: "Principles",
  hook: "A mole is just a chemist's dozen — but a really, really big one.",
  demos: ["mole"],
  words: "mole avogadro constant 6.0 x 10^23 molar mass moles mass empirical formula molecular formula molar volume 24 dm3 rtp limiting reactant stoichiometry",
  sections: [
    { h: "What is a mole?",
      t: "A **mole** is an amount of substance containing **6.0 × 10²³** particles (the **Avogadro constant**).\nThe mass of 1 mole of a substance is its **molar mass**, which is its Ar or Mr **in grams** (g/mol).",
      like: "A dozen eggs = 12 eggs. A mole of atoms = 600 000 000 000 000 000 000 000 atoms. You buy eggs by the dozen; chemists \"buy\" atoms by the mole.",
      ex: "1 mol of carbon = 12 g. 1 mol of water = 18 g. Both contain 6.0 × 10²³ particles." },
    { h: "The magic triangle",
      t: "**moles = mass ÷ molar mass**  (n = m ÷ M)\nCover what you want to find: mass = moles × M.",
      dia: ["triangle:m:n:M"],
      ex: "How many moles in 10 g of CaCO₃ (M = 100)?\nn = 10 ÷ 100 = **0.1 mol**\nMass of 2 mol of NaOH (M = 40)? m = 2 × 40 = **80 g**" },
    { h: "Gases: molar volume",
      t: "**Avogadro's law:** equal volumes of all gases at the same temperature and pressure contain the same number of molecules.\nAt **r.t.p.** 1 mole of ANY gas occupies **24 dm³** (24 000 cm³). At s.t.p. it is 22.4 dm³.\nmoles of gas = volume (dm³) ÷ 24",
      ex: "Volume of 0.5 mol of CO₂ at r.t.p. = 0.5 × 24 = **12 dm³**" },
    { h: "Calculating from equations",
      t: "1. Write the balanced equation.\n2. Change what you know into **moles**.\n3. Use the **mole ratio** from the big numbers.\n4. Change the answer back to grams or dm³.",
      ex: "Mass of CO₂ from 50 g CaCO₃?\nCaCO₃ → CaO + CO₂ (ratio 1 : 1)\nmoles CaCO₃ = 50 ÷ 100 = 0.5 mol → 0.5 mol CO₂\nmass = 0.5 × 44 = **22 g**",
      tip: "Grams → moles → ratio → moles → grams. Say it like a chant: \"G to M, ratio, M to G.\"" },
    { h: "Empirical and molecular formula",
      t: "**Empirical formula**: simplest whole-number ratio of atoms. **Molecular formula**: actual number of atoms in a molecule.\nTo find the empirical formula: divide each mass (or %) by Ar → divide by the smallest → round to whole numbers.",
      ex: "A compound is 80% C and 20% H.\nC: 80 ÷ 12 = 6.67  H: 20 ÷ 1 = 20\nDivide by 6.67 → C 1 : H 3 → empirical formula **CH₃**.\nIf Mr = 30, (CH₃)ₙ = 15n = 30 → n = 2 → molecular formula **C₂H₆**." },
    { h: "Limiting reactant",
      t: "The **limiting reactant** is the one that gets used up first; it decides how much product forms. The other reactant is **in excess**.",
      like: "You have 10 bread slices and 3 cheese slices. You can only make 3 cheese sandwiches — cheese is the limiting reactant." }
  ],
  quiz: [
    { q: "How many moles are in 36 g of water (M = 18)?", o: ["0.5", "2", "18", "648"], a: 1, why: "n = 36 ÷ 18 = 2 mol." },
    { q: "What volume does 2 mol of oxygen occupy at r.t.p.?", o: ["24 dm³", "48 dm³", "12 dm³", "22.4 dm³"], a: 1, why: "2 × 24 = 48 dm³." },
    { q: "The empirical formula of C₆H₁₂O₆ is…", o: ["CH₂O", "C₆H₁₂O₆", "CHO", "C₂H₄O₂"], a: 0, why: "Divide everything by 6 → CH₂O." },
    { q: "1 mole of any substance contains…", o: ["12 particles", "6.0 × 10²³ particles", "24 particles", "100 particles"], a: 1, why: "That is the Avogadro constant." }
  ]
},
{
  id: "C06", n: 6, title: "Solutions and Volumetric Analysis", unit: "Principles",
  hook: "How do you find out how strong an acid is without tasting it? You titrate it!",
  demos: ["titration"],
  words: "solute solvent solution concentration mol/dm3 g/dm3 standard solution titration burette pipette indicator end point volumetric analysis",
  sections: [
    { h: "Solutions",
      t: "A **solution** is made when a **solute** dissolves in a **solvent**. Salt (solute) + water (solvent) → salt water (solution).\nA **concentrated** solution has a lot of solute in a little solvent; a **dilute** one has a little solute.",
      like: "Your mom's \"strong\" cup of cocoa tea vs a watery one — same cup, different amount of cocoa. That's concentration." },
    { h: "Concentration",
      t: "**Mass concentration (g/dm³)** = mass of solute ÷ volume of solution (dm³)\n**Molar concentration (mol/dm³)** = moles of solute ÷ volume (dm³)\nRemember **1 dm³ = 1000 cm³**, so divide cm³ by 1000.",
      dia: ["triangle:n:c:V"],
      ex: "4 g of NaOH (M = 40) dissolved to make 250 cm³ of solution:\nmoles = 4 ÷ 40 = 0.1 mol; V = 0.25 dm³\nc = 0.1 ÷ 0.25 = **0.4 mol/dm³**\nIn g/dm³: 4 ÷ 0.25 = **16 g/dm³** (or 0.4 × 40)" },
    { h: "Standard solutions",
      t: "A **standard solution** is one whose concentration is **known exactly**. Make it by weighing the solid accurately, dissolving it, and making it up to the mark in a **volumetric flask**." },
    { h: "Doing a titration",
      t: "1. Rinse the **pipette** with the alkali, then use it to measure exactly 25.0 cm³ into a conical flask.\n2. Add 2–3 drops of **indicator** (e.g. phenolphthalein or methyl orange).\n3. Rinse and fill the **burette** with acid; read the bottom of the meniscus at eye level.\n4. Add acid while swirling until the indicator **just changes colour** (the end point).\n5. Repeat until two results agree within 0.10 cm³ (concordant) and average them.",
      dia: ["titration"],
      tip: "Phenolphthalein: **pink in alkali**, colourless in acid. Methyl orange: **red in acid**, yellow in alkali." },
    { h: "Titration calculations",
      t: "1. Moles of the known solution = c × V(dm³).\n2. Use the **mole ratio** from the equation.\n3. Concentration of the unknown = moles ÷ V(dm³).",
      ex: "25.0 cm³ of NaOH needed 20.0 cm³ of 0.10 mol/dm³ HCl.\nHCl + NaOH → NaCl + H₂O (1 : 1)\nmoles HCl = 0.10 × 0.0200 = 0.0020 mol → moles NaOH = 0.0020\nc(NaOH) = 0.0020 ÷ 0.0250 = **0.080 mol/dm³**",
      tip: "Check the ratio! With H₂SO₄ and NaOH it is **1 : 2**." }
  ],
  quiz: [
    { q: "What is the concentration of 0.5 mol of solute in 2 dm³?", o: ["1 mol/dm³", "0.25 mol/dm³", "2.5 mol/dm³", "4 mol/dm³"], a: 1, why: "c = n ÷ V = 0.5 ÷ 2 = 0.25 mol/dm³." },
    { q: "Which apparatus measures exactly 25.0 cm³ of solution into the flask?", o: ["Burette", "Measuring cylinder", "Pipette", "Beaker"], a: 2, why: "A pipette delivers one exact fixed volume." },
    { q: "Phenolphthalein in an alkali is…", o: ["Colourless", "Pink", "Red", "Yellow"], a: 1, why: "Phenolphthalein turns pink in alkaline solution." },
    { q: "250 cm³ is how many dm³?", o: ["250", "2.5", "0.25", "25"], a: 2, why: "Divide by 1000: 0.25 dm³." }
  ]
},
{
  id: "C07", n: 7, title: "Chemical Bonding", unit: "Principles",
  hook: "Why does salt melt at 801 °C but candle wax melts in your hand?",
  demos: ["formula", "atom"],
  words: "ionic covalent metallic bond dot and cross lattice giant structure simple molecular allotropes diamond graphite van der waals sodium chloride",
  sections: [
    { h: "Why atoms bond",
      t: "Atoms bond to get a **full outer shell** (like the noble gases). They do this by **transferring** electrons (ionic bonding) or **sharing** electrons (covalent bonding)." },
    { h: "Ionic bonding",
      t: "Happens between a **metal and a non-metal**. The metal **gives** electrons to the non-metal, making oppositely charged ions that strongly **attract** each other.",
      ex: "Na (2,8,1) gives 1 electron to Cl (2,8,7) → Na⁺ (2,8) and Cl⁻ (2,8,8) → NaCl.",
      dia: ["ionic:NaCl"],
      like: "It's like a student with one extra sweet giving it to a friend who needs just one more to complete the pack. Now one is \"+\" and one is \"−\" and they stick together." },
    { h: "Covalent bonding",
      t: "Happens between **non-metals**. Atoms **share pairs of electrons**. Each shared pair is one covalent bond. Some molecules have double bonds (O₂, CO₂) or triple bonds (N₂).",
      ex: "Water: O (2,6) shares one pair with each H → H–O–H.\nMethane: C (2,4) shares one pair with each of 4 H atoms.",
      dia: ["covalent:H2O", "covalent:CH4"] },
    { h: "Metallic bonding",
      t: "Metal atoms lose their outer electrons into a **\"sea\" of delocalised electrons**. The positive metal ions are held together by their attraction to this sea.\nThat is why metals **conduct electricity** (the electrons can move) and are **malleable** (layers of ions can slide).",
      like: "Picture positive ions as rocks in a river of moving electrons — the river holds the rocks together and also carries current." },
    { h: "Properties: ionic vs simple molecular",
      t: "**Ionic solids** (giant lattices, e.g. NaCl): high melting points, usually soluble in water, conduct electricity **only when molten or dissolved** (ions are then free to move).\n**Simple molecular** (e.g. sugar, wax, iodine, water): low melting and boiling points because only weak forces (van der Waals) hold the molecules together; do not conduct.",
      tip: "Strong bonds are **inside** a molecule; weak forces are **between** molecules. Melting a simple molecular substance only breaks the weak forces." },
    { h: "Giant covalent: diamond and graphite",
      t: "**Allotropes** are different forms of the same element in the same physical state. Diamond and graphite are both pure carbon.\n**Diamond:** each C bonded to 4 others in a 3-D network → hardest natural substance, very high melting point, doesn't conduct → used in cutting tools and jewellery.\n**Graphite:** each C bonded to 3 others in **flat layers** with weak forces between layers, and 1 free electron per atom → soft, slippery (layers slide) and **conducts** → pencil \"lead\", lubricant, electrodes.",
      dia: ["diamond-graphite"] }
  ],
  quiz: [
    { q: "Which pair forms an ionic bond?", o: ["C and O", "Na and Cl", "H and Cl", "N and H"], a: 1, why: "A metal (Na) with a non-metal (Cl) transfers electrons." },
    { q: "Why does molten NaCl conduct but solid NaCl does not?", o: ["Electrons are free in the solid", "Ions are free to move when molten", "Molten salt has metal in it", "Solid salt is covalent"], a: 1, why: "In the solid the ions are locked in the lattice; when molten they can move and carry charge." },
    { q: "Why is graphite used as a lubricant?", o: ["It is very hard", "Its layers slide over each other", "It is ionic", "It has a low melting point"], a: 1, why: "Weak forces between layers let them slide." },
    { q: "How many electrons are shared in a single covalent bond?", o: ["1", "2", "3", "4"], a: 1, why: "A single bond is one shared pair = 2 electrons." }
  ]
},
{
  id: "C08", n: 8, title: "Mixtures and Separations", unit: "Principles",
  hook: "From cane field to sugar bowl: how Jamaica turns cane juice into brown sugar crystals.",
  demos: [],
  words: "mixture pure solution suspension colloid solubility filtration evaporation crystallisation distillation fractional chromatography rf separating funnel sugar cane",
  sections: [
    { h: "Pure substances and mixtures",
      t: "A **pure substance** contains only one element or compound. A **mixture** contains two or more substances **not chemically joined** — they keep their own properties and can be separated by **physical** methods." },
    { h: "Solutions, suspensions and colloids",
      t: "**Solution:** particles dissolved, clear, can't be filtered and don't settle (salt water).\n**Suspension:** big particles that **settle** and can be filtered out (muddy water, sorrel with sediment).\n**Colloid:** in between — particles don't settle and pass through filter paper but scatter light, cloudy (milk, mayonnaise, fog, jelly).",
      like: "Shake sand in water: it settles (suspension). Stir in salt: it disappears (solution). Milk stays cloudy forever (colloid)." },
    { h: "Solubility",
      t: "**Solubility** is the mass of solute that dissolves in 100 g of water at a given temperature to make a **saturated** solution. Most solids are **more soluble in hot water**; gases are **less soluble** when hot (that's why warm soda goes flat).",
      dia: ["solubility-curve"] },
    { h: "Choosing a separation method",
      t: "**Filtration:** insoluble solid from a liquid (sand from water).\n**Evaporation:** soluble solid from solution when you just want the solid (salt).\n**Crystallisation:** get pure crystals — heat to saturation, then cool slowly (copper(II) sulfate).\n**Simple distillation:** get the pure **solvent** back (pure water from sea water).\n**Fractional distillation:** separate **liquids** with different boiling points (ethanol and water; crude oil).\n**Separating funnel:** two liquids that **don't mix** (oil and water).\n**Sublimation:** one solid that sublimes (iodine or ammonium chloride from salt).\n**Chromatography:** separate dyes/colours (ink, food colouring).",
      dia: ["filtration", "distillation"] },
    { h: "Chromatography and Rf",
      t: "Spot the mixture on a pencil line, dip the paper in solvent (line above the solvent), and let the solvent rise. More soluble dyes travel further.\n**Rf = distance moved by spot ÷ distance moved by solvent**. Rf is always less than 1.",
      ex: "Spot moves 3 cm, solvent front 6 cm → Rf = **0.5**",
      dia: ["chromatography"] },
    { h: "Sugar from cane",
      t: "1. **Crush** cane with rollers and spray water to get the juice.\n2. **Clarify:** add lime (calcium hydroxide) and heat; impurities settle and are filtered off.\n3. **Evaporate** water under reduced pressure to make a thick syrup.\n4. **Crystallise:** seed with sugar crystals and cool.\n5. **Centrifuge** to spin the crystals away from the **molasses** (used to make rum and animal feed).",
      tip: "Lime is added to **neutralise acids** and make impurities clump so they can be removed." }
  ],
  quiz: [
    { q: "Best way to get pure water from sea water?", o: ["Filtration", "Simple distillation", "Chromatography", "Separating funnel"], a: 1, why: "Distillation boils off the water and condenses it, leaving the salt behind." },
    { q: "Milk is an example of a…", o: ["solution", "suspension", "colloid", "pure substance"], a: 2, why: "Milk is a colloid: tiny droplets that don't settle." },
    { q: "A dye moves 4 cm; the solvent front moves 10 cm. Rf =", o: ["2.5", "0.4", "6", "14"], a: 1, why: "4 ÷ 10 = 0.4." },
    { q: "In sugar manufacture, molasses is removed by…", o: ["filtration", "centrifuging", "sublimation", "chromatography"], a: 1, why: "A centrifuge spins the crystals away from the syrupy molasses." }
  ]
},
{
  id: "C09", n: 9, title: "The Periodic Table", unit: "Principles",
  hook: "The periodic table is a map — once you can read it, you can predict how elements you've never seen will behave.",
  demos: ["periodic", "atom"],
  words: "periodic table group period trends alkali metals halogens noble gases group II group VII period 3 reactivity metallic non-metallic mendeleev",
  sections: [
    { h: "How the table is arranged",
      t: "Elements are arranged in order of **increasing atomic number**.\n**Groups** (columns) = number of outer electrons → similar chemical properties.\n**Periods** (rows) = number of shells.\nMetals are on the **left**, non-metals on the **right**, separated by a staircase of semi-metals (metalloids).",
      dia: ["periodic"] },
    { h: "Group I: the alkali metals",
      t: "Li, Na, K… are soft metals that react with water to make an **alkali** and hydrogen: 2Na + 2H₂O → 2NaOH + H₂.\n**Reactivity increases down the group** because the outer electron is further from the nucleus and is lost more easily.",
      like: "The outer electron is like a child holding a parent's hand. Further down the group, the arm gets longer and the grip gets weaker — easier to let go!" },
    { h: "Group II",
      t: "Be, Mg, Ca, Sr, Ba: 2 outer electrons, form **2+ ions**. Reactivity also **increases down** the group. Magnesium reacts very slowly with cold water but fast with steam; calcium fizzes steadily in cold water." },
    { h: "Group VII: the halogens",
      t: "F₂ (pale yellow gas), Cl₂ (green-yellow gas), Br₂ (red-brown liquid), I₂ (dark grey solid, purple vapour).\nThey gain 1 electron to form 1− ions. **Reactivity decreases down the group** because the outer shell is further from the nucleus, so it attracts an extra electron less strongly.\nA more reactive halogen **displaces** a less reactive one from its salt: Cl₂ + 2KBr → 2KCl + Br₂ (solution turns orange).",
      tip: "Metals: reactivity goes **down ↓** the group. Non-metals (halogens): reactivity goes **up ↑** the group." },
    { h: "Group 0 and Period 3",
      t: "**Noble gases** (He, Ne, Ar) have full outer shells, so they are **unreactive** — used in balloons (He), signs (Ne) and light bulbs (Ar).\n**Across Period 3** (Na → Ar): elements change from **metal to non-metal**; oxides change from **basic** (Na₂O, MgO) to **amphoteric** (Al₂O₃) to **acidic** (SO₂, P₄O₁₀)." }
  ],
  quiz: [
    { q: "Elements in the same group have the same number of…", o: ["shells", "outer electrons", "neutrons", "protons"], a: 1, why: "The group number = number of outer-shell electrons." },
    { q: "Which is the most reactive alkali metal of these?", o: ["Lithium", "Sodium", "Potassium", "All the same"], a: 2, why: "Reactivity increases down Group I." },
    { q: "Chlorine water is added to potassium iodide. What happens?", o: ["No reaction", "Iodine is displaced (brown colour)", "Chlorine is displaced", "Potassium is displaced"], a: 1, why: "Chlorine is more reactive than iodine, so it pushes iodide out as iodine." },
    { q: "Why are noble gases unreactive?", o: ["They are metals", "They have full outer shells", "They are heavy", "They are liquids"], a: 1, why: "A full outer shell is stable, so they don't need to gain, lose or share electrons." }
  ]
},
{
  id: "C10", n: 10, title: "Acids, Bases and Salts", unit: "Principles",
  hook: "Lime juice, vinegar and your stomach all have something in common: H⁺ ions.",
  demos: ["ph"],
  words: "acid base alkali pH indicator neutralisation salt strong weak acid anhydride oxides amphoteric preparation of salts insoluble soluble precipitation titration acidic salt",
  sections: [
    { h: "What is an acid?",
      t: "An **acid** is a substance that produces **hydrogen ions, H⁺**, when dissolved in water (a proton donor). Acids taste sour and turn blue litmus **red**.\n**Strong acids** (HCl, H₂SO₄, HNO₃) ionise **completely** in water. **Weak acids** (ethanoic acid in vinegar, citric acid in limes, carbonic acid in soda) ionise only **partly**.\nAn **acid anhydride** is a non-metal oxide that reacts with water to make an acid: CO₂ + H₂O → H₂CO₃.",
      tip: "Strong/weak is about **how much it ionises**. Concentrated/dilute is about **how much water**. Don't mix them up!" },
    { h: "Reactions of acids",
      t: "**acid + metal → salt + hydrogen**  Zn + 2HCl → ZnCl₂ + H₂\n**acid + base → salt + water**  CuO + H₂SO₄ → CuSO₄ + H₂O\n**acid + carbonate → salt + water + carbon dioxide**  CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂\n(Hydrogencarbonates react the same way as carbonates.)",
      like: "Remember \"MASH\": Metal + Acid → Salt + Hydrogen." },
    { h: "Bases and alkalis",
      t: "A **base** is a metal oxide or hydroxide that **neutralises** an acid (a proton acceptor). An **alkali** is a base that **dissolves in water**, producing **OH⁻** ions (NaOH, KOH, NH₃ solution). All alkalis are bases, but not all bases are alkalis (CuO is not soluble).\nAlkalis heated with **ammonium salts** give off **ammonia** gas: NH₄Cl + NaOH → NaCl + H₂O + NH₃." },
    { h: "The pH scale and indicators",
      t: "pH runs from **0 to 14**. Below 7 = acidic (lower = stronger), **7 = neutral**, above 7 = alkaline.\n**Universal indicator** shows the pH by colour: red (strong acid) → orange/yellow → green (neutral) → blue → purple (strong alkali).",
      dia: ["ph-scale"],
      ex: "Stomach acid ≈ pH 1–2, lime juice ≈ 2, pure water 7, baking soda ≈ 9, bleach ≈ 12–13." },
    { h: "Types of oxides",
      t: "**Acidic oxides:** non-metal oxides (CO₂, SO₂) — react with alkalis.\n**Basic oxides:** metal oxides (CaO, MgO) — react with acids.\n**Amphoteric oxides:** react with both acids AND alkalis (Al₂O₃, ZnO, PbO).\n**Neutral oxides:** react with neither (CO, NO, H₂O)." },
    { h: "Salts and how to make them",
      t: "A **salt** forms when the H⁺ of an acid is replaced by a metal or ammonium ion. HCl → chlorides, H₂SO₄ → sulfates, HNO₃ → nitrates.\nA **normal salt** has all the H replaced (Na₂SO₄); an **acid salt** still has some (NaHSO₄, NaHCO₃).\n**Pick the method by solubility:**\n• Soluble salt of Na, K or NH₄ → **titration** (acid + alkali), then evaporate.\n• Other soluble salts → add **excess insoluble base, metal or carbonate** to the acid, **filter** off the excess, then crystallise (e.g. CuSO₄ from CuO).\n• **Insoluble salt** → **precipitation**: mix two solutions, filter, wash, dry (e.g. BaSO₄, PbI₂).",
      tip: "Solubility rules: all Na, K, NH₄ and nitrate salts are soluble. Chlorides are soluble except AgCl and PbCl₂. Sulfates are soluble except BaSO₄, PbSO₄ (CaSO₄ slightly). Carbonates are insoluble except Na, K, NH₄." },
    { h: "Neutralisation",
      t: "**H⁺(aq) + OH⁻(aq) → H₂O(l)** — this is the reaction in every acid–alkali neutralisation. It gives out heat (**exothermic**), so the temperature rises to a maximum at the end point.\nEveryday uses: antacids (Mg(OH)₂) for indigestion, lime to treat acidic soil, baking soda on bee stings." }
  ],
  quiz: [
    { q: "Acid + carbonate gives salt + water + …", o: ["hydrogen", "oxygen", "carbon dioxide", "ammonia"], a: 2, why: "Carbonates fizz with acids because CO₂ is given off." },
    { q: "A solution has pH 13. It is…", o: ["strongly acidic", "neutral", "weakly alkaline", "strongly alkaline"], a: 3, why: "13 is near the top of the scale → strong alkali." },
    { q: "Which method makes insoluble barium sulfate?", o: ["Titration", "Excess base and filter", "Precipitation", "Distillation"], a: 2, why: "Mix barium chloride and sodium sulfate solutions; BaSO₄ precipitates and is filtered off." },
    { q: "Zinc oxide reacts with both HCl and NaOH. It is…", o: ["acidic", "basic", "amphoteric", "neutral"], a: 2, why: "Oxides that react with both acids and alkalis are amphoteric." }
  ]
}
];
