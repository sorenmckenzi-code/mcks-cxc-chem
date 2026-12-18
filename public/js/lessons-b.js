// Lessons 11–20.
export const LESSONS_B = [
{
  id: "C11", n: 11, title: "Redox Reactions", unit: "Principles",
  hook: "Rusting, burning, bleaching and batteries — they're all redox.",
  demos: [],
  words: "oxidation reduction redox oxidising agent reducing agent oxidation number oxidation state electron transfer OIL RIG potassium manganate dichromate potassium iodide",
  sections: [
    { h: "Three ways to spot oxidation and reduction",
      t: "**Oxidation:** gain of oxygen, loss of hydrogen, **loss of electrons**, or **increase** in oxidation number.\n**Reduction:** loss of oxygen, gain of hydrogen, **gain of electrons**, or **decrease** in oxidation number.\nThey always happen **together** — that's why it's called **redox**.",
      tip: "**OIL RIG** — Oxidation Is Loss, Reduction Is Gain (of electrons).",
      ex: "CuO + H₂ → Cu + H₂O\nCuO loses oxygen → **reduced**. H₂ gains oxygen → **oxidised**." },
    { h: "Electron transfer",
      t: "Write half-equations to show electrons moving.",
      ex: "Zn + Cu²⁺ → Zn²⁺ + Cu\nZn → Zn²⁺ + 2e⁻ (zinc **loses** electrons → oxidised)\nCu²⁺ + 2e⁻ → Cu (copper ion **gains** electrons → reduced)",
      like: "Think of electrons as money. The one who loses money (oxidised) paid the other one, who gained (reduced). One person can't pay without someone receiving." },
    { h: "Oxidation numbers",
      t: "Rules: elements on their own = **0**. Simple ions = their charge (Na⁺ = +1). O is usually **−2**, H is usually **+1**. The numbers in a compound add up to **0**; in an ion they add up to the ion's charge.",
      ex: "Oxidation number of S in H₂SO₄:\n2(+1) + S + 4(−2) = 0 → S = **+6**\nMn in MnO₄⁻: Mn + 4(−2) = −1 → Mn = **+7**" },
    { h: "Oxidising and reducing agents",
      t: "An **oxidising agent** causes something else to be oxidised — so it is **itself reduced** (it takes electrons). Examples: O₂, Cl₂, acidified KMnO₄, acidified K₂Cr₂O₇, H₂O₂.\nA **reducing agent** causes something else to be reduced — so it is **itself oxidised** (it gives electrons). Examples: H₂, C, CO, reactive metals, KI, SO₂.",
      tip: "Agents do the opposite of their name to themselves: the oxidising agent gets **reduced**." },
    { h: "Lab tests",
      t: "**Test for a reducing agent:** add acidified **potassium manganate(VII)** — purple → **colourless**; or acidified **potassium dichromate(VI)** — orange → **green**.\n**Test for an oxidising agent:** add **potassium iodide** solution — colourless → **brown** (iodine is formed).",
      dia: ["redox-tests"] }
  ],
  quiz: [
    { q: "In Mg → Mg²⁺ + 2e⁻, magnesium is…", o: ["reduced", "oxidised", "neutralised", "an oxidising agent"], a: 1, why: "It loses electrons — OIL." },
    { q: "Oxidation number of Cr in Cr₂O₇²⁻?", o: ["+3", "+6", "+7", "−2"], a: 1, why: "2Cr + 7(−2) = −2 → 2Cr = +12 → Cr = +6." },
    { q: "Acidified KMnO₄ turns colourless with gas X. X is a…", o: ["oxidising agent", "reducing agent", "noble gas", "base"], a: 1, why: "Manganate(VII) is reduced, so X is a reducing agent (e.g. SO₂)." },
    { q: "An oxidising agent…", o: ["loses electrons", "gains electrons", "gains oxygen", "is oxidised"], a: 1, why: "It takes electrons from something else, so it is reduced." }
  ]
},
{
  id: "C12", n: 12, title: "Electrochemistry", unit: "Principles",
  hook: "How do you put a thin layer of silver on a spoon? Electricity and chemistry together.",
  demos: ["electrolysis"],
  words: "electrolysis electrolyte conductor cathode anode cation anion inert electrodes selective discharge electrochemical series faraday constant 96500 electroplating purification of copper",
  sections: [
    { h: "Conductors and electrolytes",
      t: "**Metallic conduction:** electrons flow through a metal or graphite; the metal is **not changed**.\n**Electrolytic conduction:** **ions** move through a molten or dissolved compound, and the compound is **decomposed**.\nAn **electrolyte** is a compound that conducts when molten or in solution. **Strong electrolytes** (NaCl, HCl) are fully ionised; **weak electrolytes** (ethanoic acid) are partly ionised; **non-electrolytes** (sugar, ethanol) don't conduct." },
    { h: "Electrolysis words",
      t: "**Electrolysis**: breaking down a compound using electricity.\n**Cathode**: negative electrode. **Anode**: positive electrode.\n**Cations** (positive ions) go to the **cathode**; **anions** (negative ions) go to the **anode**.",
      tip: "**PANIC** — Positive Anode, Negative Is Cathode. And **cations → cathode** (both start with 'cat').",
      dia: ["electrolysis"] },
    { h: "Molten compounds",
      t: "A molten binary compound gives the **metal at the cathode** and the **non-metal at the anode**.",
      ex: "Molten lead(II) bromide:\nCathode: Pb²⁺ + 2e⁻ → Pb (grey metal)\nAnode: 2Br⁻ → Br₂ + 2e⁻ (red-brown vapour)" },
    { h: "Solutions: which ion wins?",
      t: "In solution, water gives extra H⁺ and OH⁻ ions, so ions compete (**selective discharge**).\n**At the cathode:** the ion **lower** in the electrochemical series is discharged. Metals below hydrogen (Cu, Ag) are deposited; otherwise **hydrogen** is given off.\n**At the anode** (inert electrodes): OH⁻ is discharged to give **oxygen**, unless there is a **concentrated** halide (Cl⁻, Br⁻, I⁻), which gives the halogen.",
      ex: "Dilute H₂SO₄: H₂ at cathode, O₂ at anode (2 : 1 by volume) — really electrolysis of water.\nConcentrated NaCl (brine): H₂ at cathode, **Cl₂** at anode, NaOH left in solution.\nCuSO₄ with inert electrodes: **copper** at cathode, O₂ at anode, solution loses its blue colour." },
    { h: "Active electrodes and uses",
      t: "With **copper electrodes** in CuSO₄, the copper **anode dissolves** (Cu → Cu²⁺ + 2e⁻) and copper is deposited on the cathode. The blue colour stays.\n**Purifying copper:** impure copper = anode, pure copper = cathode.\n**Electroplating:** the object to be plated = **cathode**, the plating metal = anode, electrolyte contains ions of the plating metal (e.g. chrome-plated car parts, silver-plated cutlery).\n**Extraction:** reactive metals like Al and Na are made by electrolysis of molten compounds.",
      like: "Electroplating is like spray-painting with atoms — the metal ions fly to the object and stick on as a shiny coat." },
    { h: "Faraday calculations",
      t: "**Charge (Q) = current (A) × time (s)**\n1 mole of electrons carries **96 500 C** (the Faraday constant).\nCu²⁺ needs 2 mol of electrons per mole of Cu; Ag⁺ needs 1.",
      ex: "Mass of copper deposited by 2 A for 965 s?\nQ = 2 × 965 = 1930 C\nmol e⁻ = 1930 ÷ 96 500 = 0.02 mol\nCu²⁺ + 2e⁻ → Cu so mol Cu = 0.01\nmass = 0.01 × 64 = **0.64 g**" }
  ],
  quiz: [
    { q: "During electrolysis, cations move to the…", o: ["anode", "cathode", "battery", "beaker wall"], a: 1, why: "Positive ions are attracted to the negative electrode, the cathode." },
    { q: "Electrolysis of concentrated NaCl solution gives which gas at the anode?", o: ["Oxygen", "Hydrogen", "Chlorine", "Sodium"], a: 2, why: "A concentrated halide is discharged in preference to OH⁻." },
    { q: "To silver-plate a spoon, the spoon should be the…", o: ["anode", "cathode", "electrolyte", "salt bridge"], a: 1, why: "Metal ions gain electrons and coat the cathode." },
    { q: "How many coulombs is 1 mole of electrons?", o: ["96 500 C", "6.0 × 10²³ C", "24 000 C", "1 C"], a: 0, why: "That's the Faraday constant." }
  ]
},
{
  id: "C13", n: 13, title: "Energy Changes (Enthalpy)", unit: "Principles",
  hook: "Instant ice packs and hand warmers both use chemistry — one takes heat in, one gives heat out.",
  demos: [],
  words: "enthalpy exothermic endothermic energy profile activation energy bond breaking bond making heat of reaction neutralisation solution combustion delta H",
  sections: [
    { h: "Exothermic and endothermic",
      t: "**Exothermic** reactions **give out** heat to the surroundings — the temperature **rises**. Examples: burning fuels, respiration, neutralisation, rusting, adding water to quicklime. **ΔH is negative**.\n**Endothermic** reactions **take in** heat — the temperature **falls**. Examples: photosynthesis, thermal decomposition of CaCO₃, dissolving ammonium nitrate, cooking an egg. **ΔH is positive**.",
      like: "EXothermic = heat EXits. ENdothermic = heat ENters." },
    { h: "Energy profile diagrams",
      t: "In an **exothermic** profile the products are **lower** than the reactants. In an **endothermic** profile the products are **higher**.\nThe hump is the **activation energy** — the minimum energy needed for the reaction to start.",
      dia: ["energy:exo", "energy:endo"] },
    { h: "Bond breaking and making",
      t: "**Breaking** bonds **takes in** energy (endothermic). **Making** bonds **gives out** energy (exothermic).\nIf more energy is given out making new bonds than is taken in breaking old ones, the reaction is exothermic overall.",
      tip: "BBEM — **B**reaking **B**onds is **E**ndothermic, **M**aking is the opposite." },
    { h: "Calculating heat changes",
      t: "**Heat change (J) = m × c × ΔT**\nm = mass of solution (g) — assume 1 cm³ = 1 g. c = 4.2 J/g/°C (water). ΔT = temperature change.\nThen ΔH = heat change ÷ moles that reacted (in kJ/mol), with a **minus sign if the temperature went up**.",
      ex: "50 cm³ of HCl + 50 cm³ of NaOH (0.05 mol each), temperature rises 6.5 °C.\nHeat = 100 × 4.2 × 6.5 = 2730 J = 2.73 kJ\nΔH = −2.73 ÷ 0.05 = **−54.6 kJ/mol** (exothermic)" }
  ],
  quiz: [
    { q: "When ammonium nitrate dissolves the beaker feels cold. This is…", o: ["exothermic", "endothermic", "neutral", "a redox reaction"], a: 1, why: "Heat is taken in from the surroundings, so the beaker cools." },
    { q: "In an exothermic reaction ΔH is…", o: ["positive", "negative", "zero", "always 4.2"], a: 1, why: "Energy is lost to the surroundings so ΔH < 0." },
    { q: "Breaking bonds is…", o: ["exothermic", "endothermic", "neither", "only in gases"], a: 1, why: "You must put energy in to pull atoms apart." },
    { q: "The minimum energy needed to start a reaction is the…", o: ["enthalpy", "activation energy", "bond energy", "heat capacity"], a: 1, why: "It's the hump on the energy profile." }
  ]
},
{
  id: "C14", n: 14, title: "Rates of Reaction", unit: "Principles",
  hook: "Why does food spoil slower in the fridge, and why does powdered sugar burn faster than a sugar cube?",
  demos: ["rates"],
  words: "rate of reaction speed collision theory temperature concentration surface area particle size catalyst pressure light graph gas syringe",
  sections: [
    { h: "What is rate?",
      t: "**Rate of reaction** is how fast reactants are used up or products are made — change in amount ÷ time.\nYou can measure it by: collecting **gas** in a gas syringe, measuring **mass loss** on a balance as gas escapes, or timing how long a **precipitate** takes to hide a cross (sodium thiosulfate + acid).",
      dia: ["rate-graph"],
      tip: "On a graph, the **steeper** the curve, the **faster** the reaction. When the line goes flat, the reaction has stopped (a reactant is used up)." },
    { h: "Collision theory",
      t: "Particles must **collide** with **enough energy** (at least the activation energy) and in the right direction to react. Anything that makes **more successful collisions per second** speeds up the reaction.",
      like: "Think of dominoes falling only if pushed hard enough. More pushes, harder pushes → more dominoes fall per second." },
    { h: "The five factors",
      t: "**Temperature ↑**: particles move faster → collide more often and with more energy. (Fridges slow food spoiling.)\n**Concentration ↑** (or **pressure ↑** for gases): more particles in the same space → more collisions.\n**Surface area ↑** (smaller pieces / powder): more particles exposed → more collisions. (Powder burns faster than a lump.)\n**Catalyst**: speeds up the reaction **without being used up** by giving a route with **lower activation energy**. (MnO₂ for H₂O₂; enzymes in the body.)\n**Light**: speeds up some reactions (photosynthesis, silver salts in photography).",
      tip: "For exam answers always link the factor → **more frequent collisions** (or more energetic collisions) → faster rate." },
    { h: "Reading graphs",
      t: "If you use the **same amounts** but change a condition (temperature, catalyst, powder), the curve is **steeper** but ends at the **same final height** — the same amount of product.\nIf you use **more** reactant, the curve ends **higher**.",
      ex: "Marble chips vs marble powder with the same acid: the powder line rises faster, but both lines level off at the same volume of CO₂." }
  ],
  quiz: [
    { q: "Why does powdered CaCO₃ react faster with acid than chips?", o: ["It is hotter", "It has a larger surface area", "It is a catalyst", "It is more concentrated"], a: 1, why: "More surface exposed means more collisions per second." },
    { q: "A catalyst works by…", o: ["raising the temperature", "lowering the activation energy", "adding more particles", "being used up"], a: 1, why: "It gives an alternative route with lower activation energy." },
    { q: "On a rate graph, the reaction is fastest where the line is…", o: ["flat", "steepest", "lowest", "longest"], a: 1, why: "Steeper = more product per second." },
    { q: "Food spoils more slowly in a fridge because…", o: ["there is less light", "low temperature slows reactions", "the air is dry", "bacteria are killed"], a: 1, why: "Lower temperature → slower particles → fewer successful collisions." }
  ]
},
{
  id: "C15", n: 15, title: "Hydrocarbons: Alkanes and Alkenes", unit: "Organic",
  hook: "The gas in your stove, the petrol in the bus and plastic bags all come from hydrocarbons.",
  demos: ["organic"],
  words: "organic hydrocarbon alkane alkene homologous series general formula isomer isomerism methane ethane propane butane ethene propene saturated unsaturated bromine substitution addition combustion cracking",
  sections: [
    { h: "Carbon is special",
      t: "Carbon has 4 outer electrons, so each C atom makes **4 bonds**. Carbon atoms can join to each other in **straight chains, branched chains and rings**, with **single, double or triple** bonds. That's why there are millions of organic compounds.\nA **hydrocarbon** contains **only carbon and hydrogen**." },
    { h: "Homologous series",
      t: "A **homologous series** is a family of compounds that:\n• have the **same general formula**,\n• differ by **CH₂** from one member to the next,\n• have the **same functional group** and similar chemical properties,\n• show a **gradual change** in physical properties (boiling point rises as the chain gets longer).",
      tip: "Name starts tell the number of carbons: **Meth** 1, **Eth** 2, **Prop** 3, **But** 4, **Pent** 5. Memory trick: \"**M**y **E**ats **P**eanut **B**utter\"." },
    { h: "Alkanes: CₙH₂ₙ₊₂",
      t: "Alkanes are **saturated** — only **single** C–C bonds. Methane CH₄, ethane C₂H₆, propane C₃H₈, butane C₄H₁₀.\n**Reactions:** they are fairly unreactive.\n• **Combustion:** CH₄ + 2O₂ → CO₂ + 2H₂O (great fuels — LPG is propane/butane).\n• **Substitution** with chlorine or bromine in **UV light**: CH₄ + Cl₂ → CH₃Cl + HCl (an H is swapped for a Cl).",
      dia: ["alkane:1", "alkane:4"] },
    { h: "Alkenes: CₙH₂ₙ",
      t: "Alkenes are **unsaturated** — they have a **C=C double bond**. Ethene C₂H₄, propene C₃H₆, butene C₄H₈.\nThe double bond makes them **more reactive**. They undergo **addition** reactions:\n• with **bromine** → dibromoalkane (decolourises)\n• with **hydrogen** (Ni catalyst) → alkane (used to harden vegetable oils into margarine)\n• with **steam** (H₃PO₄ catalyst) → alcohol\n• with each other → **polymers** (polyethene)",
      dia: ["alkene:2"] },
    { h: "Test: alkane or alkene?",
      t: "Shake with **bromine water** (or bromine in tetrachloromethane): **alkene** turns it from **orange-brown to colourless** quickly; an alkane does not (in the dark).\nAcidified **KMnO₄** also goes from purple to colourless with alkenes.",
      tip: "Bromine water test is a favourite CSEC question — learn it word for word." },
    { h: "Isomers",
      t: "**Structural isomers** have the **same molecular formula** but **different structural (displayed) formulae**.",
      ex: "C₄H₁₀ has two isomers: **butane** (straight chain) and **2-methylpropane** (branched).\nBut-1-ene and but-2-ene are isomers of C₄H₈ (the double bond is in a different place).",
      dia: ["isomers:C4H10"] }
  ],
  quiz: [
    { q: "General formula of the alkanes?", o: ["CₙH₂ₙ", "CₙH₂ₙ₊₂", "CₙH₂ₙ₊₁OH", "CₙH₂ₙ₋₂"], a: 1, why: "Alkanes: CₙH₂ₙ₊₂ (e.g. C₃H₈)." },
    { q: "Ethene decolourises bromine water because it…", o: ["is an alkane", "has a C=C double bond", "is a gas", "contains oxygen"], a: 1, why: "Bromine adds across the double bond." },
    { q: "Alkanes react with chlorine in UV light by…", o: ["addition", "substitution", "neutralisation", "polymerisation"], a: 1, why: "A hydrogen atom is replaced (substituted) by a chlorine atom." },
    { q: "Butane and 2-methylpropane are…", o: ["isotopes", "isomers", "allotropes", "polymers"], a: 1, why: "Same molecular formula C₄H₁₀, different structures." }
  ]
},
{
  id: "C16", n: 16, title: "Alcohols, Acids and Esters", unit: "Organic",
  hook: "Rum, vinegar and the sweet smell of pear drops: one family tree.",
  demos: ["organic"],
  words: "alcohol ethanol fermentation hydroxyl OH carboxylic acid ethanoic acid vinegar ester esterification soap saponification oxidation dehydration yeast",
  sections: [
    { h: "Alcohols: CₙH₂ₙ₊₁OH",
      t: "Alcohols have the **–OH (hydroxyl)** functional group. Methanol CH₃OH, **ethanol C₂H₅OH**, propanol C₃H₇OH.\nEthanol is a colourless liquid, mixes with water, boils at 78 °C." },
    { h: "Making ethanol",
      t: "**Fermentation:** yeast turns sugar (glucose) into ethanol and CO₂, warm (about 35 °C), **no air**:\nC₆H₁₂O₆ → 2C₂H₅OH + 2CO₂\nThis is how rum is made from **molasses** in Jamaica (then distilled to make it stronger).\n**From ethene:** ethene + steam with a phosphoric acid catalyst at high temperature and pressure: C₂H₄ + H₂O → C₂H₅OH.",
      like: "Yeast are tiny workers who eat sugar and \"breathe out\" CO₂ — that's why dough rises and why fermenting juice bubbles." },
    { h: "Reactions of ethanol",
      t: "• **Combustion:** C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O (a fuel).\n• **With sodium:** gives hydrogen gas.\n• **Oxidation** with acidified K₂Cr₂O₇ (orange → green) or KMnO₄ → **ethanoic acid**. (Wine left open turns sour the same way — that's the **breathalyser** idea too.)\n• **Dehydration** with hot concentrated H₂SO₄ or Al₂O₃ → **ethene** + water.\n• With a carboxylic acid → **ester**." },
    { h: "Carboxylic acids: –COOH",
      t: "Ethanoic acid CH₃COOH is in **vinegar**. It is a **weak acid** — it partly ionises.\nIt reacts like other acids (but more slowly):\n• with metals → salt + hydrogen\n• with bases → salt + water\n• with carbonates → salt + water + CO₂\nThe salts are **ethanoates** (e.g. sodium ethanoate CH₃COONa)." },
    { h: "Esters",
      t: "**Alcohol + carboxylic acid ⇌ ester + water** (concentrated H₂SO₄ catalyst, warm). This is **esterification**.\nethanol + ethanoic acid → **ethyl ethanoate** + water\nEsters have **sweet, fruity smells** — used in perfumes and food flavourings.\nEsters can be **hydrolysed** back to acid and alcohol. Hydrolysing **fats** (big esters) with NaOH makes **soap** — this is **saponification**.",
      tip: "Naming esters: alcohol part first (**ethyl**), acid part second (**ethanoate**)." }
  ],
  quiz: [
    { q: "The functional group of alcohols is…", o: ["–COOH", "–OH", "C=C", "–COO–"], a: 1, why: "Alcohols contain the hydroxyl group, –OH." },
    { q: "Fermentation needs…", o: ["oxygen and 100 °C", "yeast, sugar and no air", "a nickel catalyst", "UV light"], a: 1, why: "Yeast ferments sugar anaerobically (without air)." },
    { q: "Ethanol + ethanoic acid gives…", o: ["ethene", "ethyl ethanoate", "methane", "sodium ethanoate"], a: 1, why: "An alcohol and an acid make an ester (esterification)." },
    { q: "Making soap from fat and NaOH is called…", o: ["fermentation", "saponification", "cracking", "distillation"], a: 1, why: "Alkaline hydrolysis of fats is saponification." }
  ]
},
{
  id: "C17", n: 17, title: "Crude Oil and Fuels", unit: "Organic",
  hook: "Crude oil is a black, sticky soup — and one tall tower sorts it into gas, petrol, diesel and asphalt.",
  demos: [],
  words: "crude oil petroleum natural gas fossil fuel fractional distillation fractions refinery gas gasoline petrol naphtha kerosene diesel lubricating oil bitumen cracking alternative energy",
  sections: [
    { h: "Fossil fuels",
      t: "**Petroleum (crude oil)** and **natural gas** formed over millions of years from dead sea creatures buried under heat and pressure. They are mixtures of **hydrocarbons** and are **non-renewable**.\nNatural gas is mainly **methane**." },
    { h: "Fractional distillation",
      t: "Crude oil is heated and the vapour rises up a **fractionating column** that is **hot at the bottom and cool at the top**. Each fraction condenses at the level where the temperature matches its boiling point.\nSmall molecules (low boiling points) come out at the **top**; big molecules come out at the **bottom**.",
      dia: ["fractionating-column"],
      like: "Like a school building where the youngest (smallest) students go up to the top floor fast and the big seniors stay on the ground floor." },
    { h: "Fractions and their uses",
      t: "**Refinery gas** (C1–C4): bottled cooking gas (LPG).\n**Gasoline/petrol** (C5–C10): car fuel.\n**Naphtha**: making chemicals and plastics.\n**Kerosene/paraffin** (C10–C16): jet fuel, lamps, stoves.\n**Diesel** (C14–C20): buses, trucks, generators.\n**Lubricating oil and wax**: engine oil, candles.\n**Bitumen/asphalt** (largest): road surfaces, roofing.",
      tip: "Going down the column: boiling point ↑, viscosity (thickness) ↑, flammability ↓, darker colour." },
    { h: "Cracking",
      t: "**Cracking** breaks **long** alkane molecules into **shorter, more useful** alkanes and **alkenes**, using heat and a **catalyst** (e.g. aluminium oxide / zeolite).\nWhy? There is more long-chain oil than people need, but lots of demand for petrol and for alkenes to make plastics.",
      ex: "C₁₀H₂₂ → C₈H₁₈ (petrol) + C₂H₄ (ethene, for plastics)" },
    { h: "Problems and alternatives",
      t: "Burning fossil fuels releases **CO₂** (global warming), **CO** (poisonous), **SO₂** and nitrogen oxides (acid rain); oil spills harm sea life.\n**Alternatives:** solar, wind, hydro-electric, geothermal, biogas, ethanol from sugar cane (biofuel). Jamaica uses wind farms (e.g. Wigton) and solar." }
  ],
  quiz: [
    { q: "Which fraction comes out at the top of the column?", o: ["Bitumen", "Diesel", "Refinery gas", "Lubricating oil"], a: 2, why: "Smallest molecules, lowest boiling points → top." },
    { q: "Cracking produces…", o: ["longer alkanes", "shorter alkanes and alkenes", "only methane", "crude oil"], a: 1, why: "Large molecules are broken into smaller alkanes and alkenes." },
    { q: "Bitumen is used for…", o: ["jet fuel", "road surfaces", "cooking gas", "perfume"], a: 1, why: "It's the thick, heavy fraction used for roads and roofs." },
    { q: "Natural gas is mainly…", o: ["ethane", "methane", "butane", "hydrogen"], a: 1, why: "Natural gas is mostly methane, CH₄." }
  ]
},
{
  id: "C18", n: 18, title: "Polymers and Large Molecules", unit: "Organic",
  hook: "A plastic bag is just thousands of tiny ethene molecules holding hands.",
  demos: ["organic"],
  words: "polymer monomer addition polymerisation condensation polymerisation polyethene polythene PVC polystyrene nylon polyamide terylene polyester starch protein polysaccharide hydrolysis fats biodegradable plastics",
  sections: [
    { h: "Monomers and polymers",
      t: "A **polymer** is a very large molecule made by joining lots of small molecules called **monomers**. The process is **polymerisation**.",
      like: "Monomers are paper clips; a polymer is a long chain of paper clips hooked together." },
    { h: "Addition polymers",
      t: "Monomers with a **C=C double bond** open up and join, with **nothing else formed**.\n• ethene → **polyethene** (plastic bags, bottles)\n• chloroethene → **PVC** (pipes, raincoats, wire insulation)\n• phenylethene → **polystyrene** (food boxes, packaging)\n• propene → **polypropene** (ropes, crates)",
      dia: ["polymerise"],
      tip: "To draw the repeat unit: take the monomer, change C=C to C–C, and add **extension bonds** on each side with brackets and 'n'." },
    { h: "Condensation polymers",
      t: "Monomers join and a **small molecule (usually water)** is given off each time.\n• **Polyamides** (nylon, and proteins): amide links –CONH–. Nylon: ropes, clothing, fishing line.\n• **Polyesters** (Terylene): ester links –COO–. Clothing, bottles.\n• **Polysaccharides** (starch, cellulose): glucose units joined by –O– links." },
    { h: "Natural polymers and food tests",
      t: "**Proteins** are made from **amino acids**. Hydrolysing a protein (with acid, or enzymes in digestion) breaks it back into amino acids.\n**Starch** hydrolysed with acid (or the enzyme amylase in your mouth) gives glucose.\n**Tests:** Starch + **iodine** → blue-black. Reducing sugar + **Benedict's** solution, heated → brick-red. Fat → **grease spot** on paper / cloudy emulsion with ethanol and water. Protein + **biuret** → purple." },
    { h: "Plastics and the environment",
      t: "Plastics are light, strong, cheap, waterproof and don't rust — but most are **non-biodegradable**. They block drains and gullies (flooding!), harm turtles and fish, and burning them gives toxic fumes.\n**Solutions:** reduce, reuse, **recycle**, biodegradable plastics, Jamaica's ban on single-use plastic bags and styrofoam." }
  ],
  quiz: [
    { q: "The monomer of polyethene is…", o: ["ethane", "ethene", "ethanol", "glucose"], a: 1, why: "Ethene has the C=C needed for addition polymerisation." },
    { q: "Nylon is made by…", o: ["addition polymerisation", "condensation polymerisation", "cracking", "fermentation"], a: 1, why: "Water is given off as the monomers join — condensation." },
    { q: "Starch turns iodine solution…", o: ["brick-red", "purple", "blue-black", "colourless"], a: 2, why: "Iodine is the starch test: blue-black." },
    { q: "A big problem with most plastics is that they are…", o: ["biodegradable", "non-biodegradable", "too heavy", "soluble"], a: 1, why: "They don't break down, so they build up in the environment." }
  ]
},
{
  id: "C19", n: 19, title: "Metals and Their Reactivity", unit: "Inorganic",
  hook: "Why do pots use aluminium, wires use copper and jewellery use gold?",
  demos: ["reactivity"],
  words: "metal properties alloy steel brass bronze reactivity series displacement water steam acid hydroxide nitrate carbonate decomposition malleable ductile",
  sections: [
    { h: "Properties of metals",
      t: "**Physical:** shiny, good conductors of heat and electricity, **malleable** (can be hammered into shape), **ductile** (drawn into wires), high melting points (except mercury), usually dense and strong.\n**Chemical:** react with oxygen to form **basic oxides**, many react with water or acids to give hydrogen, and they form **positive ions**." },
    { h: "Alloys",
      t: "An **alloy** is a mixture of a metal with other elements. Alloys are often **harder and stronger** than the pure metal because the different-sized atoms **stop the layers sliding**.\n• **Steel** (iron + carbon): buildings, cars, tools\n• **Stainless steel** (iron + chromium + nickel): cutlery, sinks — doesn't rust\n• **Brass** (copper + zinc): door handles, musical instruments\n• **Bronze** (copper + tin): medals, statues\n• **Solder** (tin + lead/silver): joining wires\n• **Duralumin** (aluminium + copper): aircraft",
      dia: ["alloy"] },
    { h: "The reactivity series",
      t: "Most reactive → least: **K, Na, Ca, Mg, Al, (C), Zn, Fe, Pb, (H), Cu, Ag, Au**.\n• K, Na, Ca react with **cold water** (K and Na violently).\n• Mg, Zn, Fe react with **steam**.\n• Metals above hydrogen react with dilute acids to give hydrogen; Cu, Ag, Au don't.\n• Aluminium seems unreactive because of a protective **oxide layer**.",
      dia: ["reactivity-series"],
      tip: "\"**P**lease **S**end **C**harlie's **M**onkeys **A**nd **Z**ebras **I**n **L**arge **H**ouses **C**arefully **S**aving **G**old\" = K Na Ca Mg Al Zn Fe Pb H Cu Ag Au." },
    { h: "Displacement",
      t: "A **more reactive metal displaces** a less reactive metal from a solution of its salt.",
      ex: "Iron nail in copper(II) sulfate: Fe + CuSO₄ → FeSO₄ + Cu\nThe nail gets a pink-brown coat of copper and the blue solution fades to pale green." },
    { h: "Heating metal compounds",
      t: "The **more reactive** the metal, the **more stable** its compounds are to heat.\n**Carbonates:** Na and K carbonates don't decompose; others give oxide + CO₂ (CaCO₃ → CaO + CO₂).\n**Nitrates:** Na, K → nitrite + O₂. Others → oxide + **NO₂** (brown gas) + O₂.\n**Hydroxides:** Na, K stable; others → oxide + water." }
  ],
  quiz: [
    { q: "Which metal reacts with cold water most violently?", o: ["Magnesium", "Iron", "Potassium", "Copper"], a: 2, why: "Potassium is at the top of the reactivity series." },
    { q: "Brass is an alloy of…", o: ["iron and carbon", "copper and zinc", "copper and tin", "lead and tin"], a: 1, why: "Brass = copper + zinc." },
    { q: "Iron is put in copper(II) sulfate. What forms?", o: ["No reaction", "Copper and iron(II) sulfate", "Hydrogen", "Iron oxide"], a: 1, why: "Iron is more reactive, so it displaces copper." },
    { q: "Why are alloys harder than pure metals?", o: ["They contain ions", "Different-sized atoms stop layers sliding", "They are covalent", "They have no electrons"], a: 1, why: "Odd-sized atoms disrupt the neat layers." }
  ]
},
{
  id: "C20", n: 20, title: "Extraction and Uses of Metals", unit: "Inorganic",
  hook: "Jamaica's red bauxite hills are full of aluminium — but getting it out needs a LOT of electricity.",
  demos: ["reactivity"],
  words: "extraction ore bauxite alumina aluminium electrolysis cryolite iron blast furnace haematite coke limestone slag steel corrosion rusting galvanising sacrificial protection",
  sections: [
    { h: "Which method?",
      t: "It depends on the metal's place in the reactivity series:\n• **Very reactive** (K, Na, Ca, Mg, **Al**): electrolysis of the **molten** compound.\n• **Middle** (Zn, **Fe**, Pb): **reduction with carbon (coke)** or carbon monoxide.\n• **Unreactive** (Au, Ag): found **native** (as the metal itself).",
      dia: ["reactivity-series"] },
    { h: "Aluminium from bauxite",
      t: "In Jamaica **bauxite** is mined and refined into **alumina (Al₂O₃)** (Bayer process) at plants like Jamalco and Windalco.\nAlumina is dissolved in molten **cryolite** (lowers the melting point and saves energy) and **electrolysed** with **carbon electrodes**.\nCathode: Al³⁺ + 3e⁻ → Al\nAnode: 2O²⁻ → O₂ + 4e⁻ — the oxygen burns the carbon anodes away, so they must be **replaced** regularly.",
      dia: ["aluminium-cell"] },
    { h: "Iron in the blast furnace",
      t: "Raw materials: **iron ore (haematite, Fe₂O₃), coke (C), limestone (CaCO₃)** and hot air.\n1. Coke burns: C + O₂ → CO₂ (very hot)\n2. CO₂ + C → 2CO\n3. **CO reduces the ore**: Fe₂O₃ + 3CO → 2Fe + 3CO₂\n4. Limestone removes sandy impurities as **slag**: CaCO₃ → CaO + CO₂; CaO + SiO₂ → CaSiO₃\nMolten iron sinks to the bottom; slag floats on top.",
      dia: ["blast-furnace"] },
    { h: "Uses linked to properties",
      t: "**Aluminium:** light, doesn't corrode, good conductor → aircraft, window frames, drink cans, overhead cables, foil.\n**Iron/steel:** strong, cheap → buildings, bridges, cars; cast iron for Dutch pots.\n**Lead:** dense, resists corrosion → car batteries, radiation shielding (no longer in paint or petrol because it is toxic)." },
    { h: "Corrosion (rusting)",
      t: "Iron rusts when it has **both water and oxygen**. Rust is hydrated iron(III) oxide. Salt water (near the sea!) and acid rain make it faster.\n**Prevention:** paint, oil/grease, plastic coating, **galvanising** (zinc coat — zinc-roofing sheets), tin-plating cans, alloying (stainless steel), and **sacrificial protection** — a more reactive metal (Mg or Zn) attached to the iron corrodes instead (ships, pipelines).",
      like: "Sacrificial protection is like a bodyguard who takes the hit for the VIP — the zinc rusts so the iron doesn't.",
      dia: ["rust-test"] }
  ],
  quiz: [
    { q: "Aluminium is extracted by…", o: ["heating with carbon", "electrolysis", "finding it native", "filtration"], a: 1, why: "Al is too reactive to be reduced by carbon." },
    { q: "Why is cryolite used?", o: ["To make Al more reactive", "To lower the melting point and save energy", "To colour the aluminium", "To stop the anode burning"], a: 1, why: "Alumina dissolves in molten cryolite at a much lower temperature." },
    { q: "In the blast furnace the main reducing agent is…", o: ["limestone", "carbon monoxide", "oxygen", "slag"], a: 1, why: "CO takes the oxygen from Fe₂O₃." },
    { q: "Rusting needs…", o: ["water only", "oxygen only", "water and oxygen", "salt and heat"], a: 2, why: "Both water and oxygen must be present." }
  ]
}
];
