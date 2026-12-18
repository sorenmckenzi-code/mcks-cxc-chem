// Lessons 21–29.
export const LESSONS_C = [
{
  id: "C21", n: 21, title: "Qualitative Analysis", unit: "Inorganic",
  hook: "Be a chemistry detective: find out what's in a mystery powder from colours, smells and fizzes.",
  demos: ["qa"],
  words: "qualitative analysis test for gases cations anions precipitate sodium hydroxide aqueous ammonia hydrogen oxygen carbon dioxide ammonia chlorine sulfur dioxide water limewater splint litmus silver nitrate barium chloride",
  sections: [
    { h: "How QA works",
      t: "**Qualitative analysis** finds out **what** is in a substance (not how much). You look at colour, heat it, add reagents and **observe** — colours, precipitates, gases, smells.\nAlways write **observations** (what you see) and **inferences** (what it means) separately.",
      tip: "Observation: \"white precipitate formed\". Inference: \"Zn²⁺, Al³⁺ or Pb²⁺ may be present\". Don't mix them." },
    { h: "Tests for gases",
      t: "**Hydrogen (H₂):** lighted splint → **squeaky pop**.\n**Oxygen (O₂):** glowing splint **relights**.\n**Carbon dioxide (CO₂):** turns **limewater milky**.\n**Ammonia (NH₃):** pungent smell; turns damp **red litmus blue**.\n**Chlorine (Cl₂):** green-yellow; **bleaches** damp litmus (turns red first).\n**Sulfur dioxide (SO₂):** choking smell; turns acidified **K₂Cr₂O₇ orange → green** (or KMnO₄ purple → colourless).\n**Water vapour:** turns anhydrous **cobalt chloride paper blue → pink** (or white anhydrous CuSO₄ → blue).",
      dia: ["gas-tests"] },
    { h: "Tests for cations (metal ions)",
      t: "Add **NaOH(aq)** dropwise, then in excess:\n• **Al³⁺, Zn²⁺, Pb²⁺:** white ppt, **dissolves in excess**\n• **Ca²⁺:** white ppt, insoluble in excess\n• **Cu²⁺:** **blue** ppt\n• **Fe²⁺:** **dirty green** ppt\n• **Fe³⁺:** **red-brown** ppt\n• **NH₄⁺:** no ppt; warm → **ammonia** gas\nThen use **NH₃(aq)** to split the white ones: **Zn²⁺** ppt dissolves in excess ammonia; Al³⁺ and Pb²⁺ don't. Cu²⁺ ppt dissolves in excess ammonia to give a **deep blue** solution.\n**Pb²⁺ vs Al³⁺:** add KI → Pb²⁺ gives a **bright yellow** ppt.",
      dia: ["cation-colours"],
      like: "Fe³⁺ looks like rust (red-brown) and Fe²⁺ looks like swamp water (dirty green). Copper is blue like the Caribbean sea." },
    { h: "Tests for anions",
      t: "**Carbonate CO₃²⁻:** add dilute acid → fizzes, gas turns limewater milky.\n**Sulfate SO₄²⁻:** add dilute HNO₃ then **barium nitrate/chloride** → **white ppt**.\n**Sulfite SO₃²⁻:** add barium ions → white ppt that dissolves in acid giving SO₂.\n**Chloride Cl⁻:** dilute HNO₃ then **silver nitrate** → **white** ppt (dissolves in ammonia).\n**Bromide Br⁻:** silver nitrate → **cream** ppt.\n**Iodide I⁻:** silver nitrate → **yellow** ppt; or lead nitrate → bright yellow.\n**Nitrate NO₃⁻:** add NaOH and **aluminium foil**, warm → **ammonia** gas (red litmus → blue). Or brown ring test.",
      tip: "Silver halides: Cl white, Br cream, I yellow — they get darker as you go down the group." }
  ],
  quiz: [
    { q: "A gas relights a glowing splint. It is…", o: ["hydrogen", "oxygen", "carbon dioxide", "chlorine"], a: 1, why: "Oxygen relights a glowing splint." },
    { q: "NaOH(aq) gives a red-brown precipitate. The ion is…", o: ["Fe²⁺", "Fe³⁺", "Cu²⁺", "Zn²⁺"], a: 1, why: "Iron(III) hydroxide is red-brown." },
    { q: "Silver nitrate gives a white precipitate. The anion is…", o: ["chloride", "iodide", "sulfate", "nitrate"], a: 0, why: "Silver chloride is white." },
    { q: "Which gas turns limewater milky?", o: ["O₂", "H₂", "CO₂", "NH₃"], a: 2, why: "CO₂ forms insoluble calcium carbonate in limewater." }
  ]
},
{
  id: "C22", n: 22, title: "Non-metals", unit: "Inorganic",
  hook: "The air you breathe, the chlorine in the pool and the fertiliser on the farm — all non-metals at work.",
  demos: ["periodic"],
  words: "non-metal hydrogen oxygen nitrogen carbon sulfur chlorine phosphorus silicon ammonia haber process contact process sulfuric acid chlorine production uses preparation",
  sections: [
    { h: "Metals vs non-metals",
      t: "Non-metals are usually **dull**, **poor conductors** (except graphite), **brittle** when solid, and have **low melting and boiling points**. Many are gases. They form **acidic or neutral oxides**, form **negative ions** or share electrons, and act as **oxidising agents** (they gain electrons)." },
    { h: "Making gases in the lab",
      t: "**Hydrogen:** zinc + dilute HCl; collect over water.\n**Oxygen:** decompose hydrogen peroxide with a **MnO₂ catalyst**; collect over water.\n**Carbon dioxide:** marble chips (CaCO₃) + dilute HCl; collect by downward delivery (it's denser than air).\n**Ammonia:** heat an ammonium salt with an alkali (NH₄Cl + Ca(OH)₂); dry with CaO; collect by **upward delivery** (it's lighter than air and very soluble).\n**Chlorine:** concentrated HCl + an oxidising agent like MnO₂ or KMnO₄ (fume cupboard!).",
      dia: ["gas-collect"] },
    { h: "Ammonia: the Haber process",
      t: "N₂ + 3H₂ ⇌ 2NH₃\nConditions: about **450 °C, 200 atm, iron catalyst**. Unreacted gases are recycled.\nUses: **fertilisers** (ammonium nitrate, ammonium sulfate, urea), nitric acid, cleaning products." },
    { h: "Sulfuric acid: the Contact process",
      t: "1. Burn sulfur: S + O₂ → SO₂\n2. 2SO₂ + O₂ ⇌ 2SO₃ (**vanadium(V) oxide** catalyst, about 450 °C, 1–2 atm)\n3. SO₃ is absorbed into concentrated H₂SO₄ → oleum, then diluted with water.\nUses: fertilisers, car batteries, detergents, paints, making other chemicals." },
    { h: "Chlorine and other non-metals",
      t: "**Chlorine** is made by electrolysis of **brine** (concentrated NaCl). Uses: water treatment (kills bacteria), bleach, PVC, disinfectants.\n**Carbon:** diamond (cutting), graphite (pencils, electrodes), charcoal (filters).\n**Sulfur:** making sulfuric acid, vulcanising rubber, fungicides.\n**Nitrogen:** fertilisers, liquid N₂ for freezing, food packaging (stops spoiling).\n**Phosphorus:** fertilisers, matches.\n**Silicon:** computer chips, solar cells, glass (from silica)." }
  ],
  quiz: [
    { q: "The catalyst in the Haber process is…", o: ["vanadium(V) oxide", "iron", "nickel", "platinum"], a: 1, why: "Iron catalyses N₂ + 3H₂ ⇌ 2NH₃." },
    { q: "Ammonia is collected by upward delivery because it is…", o: ["denser than air", "lighter than air and very soluble", "coloured", "poisonous"], a: 1, why: "It's less dense than air and dissolves in water, so you can't collect it over water." },
    { q: "Chlorine is added to drinking water to…", o: ["make it taste better", "kill bacteria", "add minerals", "remove salt"], a: 1, why: "Chlorine is a disinfectant." },
    { q: "The Contact process makes…", o: ["ammonia", "sulfuric acid", "chlorine", "nitric acid"], a: 1, why: "It converts SO₂ to SO₃ for sulfuric acid." }
  ]
},
{
  id: "C23", n: 23, title: "Conservation of Materials in the Environment", unit: "Everyday chemistry",
  hook: "The carbon in your body might once have been in a dinosaur. Atoms get recycled!",
  demos: [],
  words: "carbon cycle nitrogen cycle photosynthesis respiration combustion decomposition nitrogen fixation nitrifying denitrifying bacteria lightning metals in living systems iron haemoglobin calcium magnesium chlorophyll",
  sections: [
    { h: "Metals in living things",
      t: "Tiny amounts of metals are vital:\n• **Iron** — in **haemoglobin**, carries oxygen in blood (too little → anaemia).\n• **Calcium** — bones and teeth.\n• **Magnesium** — in **chlorophyll**, so plants can photosynthesise.\n• **Sodium and potassium** — nerve signals, fluid balance.\n• **Zinc and copper** — help enzymes work.\nBut **heavy metals** like **lead** and **mercury** are toxic and build up in food chains." },
    { h: "The carbon cycle",
      t: "Carbon moves between the air, living things, the ocean and rocks.\n**Removes CO₂ from the air:** photosynthesis (6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂), dissolving in oceans, forming shells/limestone.\n**Adds CO₂ to the air:** respiration, **combustion** of fuels, decay by decomposers, volcanoes.\nToo much burning and cutting down forests → more CO₂ → **global warming**.",
      dia: ["carbon-cycle"] },
    { h: "The nitrogen cycle",
      t: "Air is 78% N₂, but plants can't use N₂ directly — they need **nitrates**.\n• **Nitrogen fixation:** bacteria in root nodules of **legumes** (peas, gungo peas, beans) and **lightning** turn N₂ into nitrogen compounds; also the Haber process.\n• **Plants** absorb nitrates to make proteins; **animals** eat plants.\n• **Decomposers** turn dead matter and waste into **ammonium**.\n• **Nitrifying bacteria** turn ammonium → nitrites → **nitrates**.\n• **Denitrifying bacteria** (in waterlogged soil) turn nitrates back to **N₂**.",
      dia: ["nitrogen-cycle"],
      like: "Nitrogen is like a football passed around the team — air → bacteria → soil → plant → animal → decomposer → back to the air." }
  ],
  quiz: [
    { q: "Which process removes CO₂ from the air?", o: ["Respiration", "Combustion", "Photosynthesis", "Decay"], a: 2, why: "Plants take in CO₂ during photosynthesis." },
    { q: "Iron is needed in the body for…", o: ["bones", "haemoglobin", "chlorophyll", "nerve signals only"], a: 1, why: "Haemoglobin contains iron and carries oxygen." },
    { q: "Bacteria in root nodules of legumes carry out…", o: ["denitrification", "nitrogen fixation", "combustion", "photosynthesis"], a: 1, why: "They convert N₂ into nitrogen compounds plants can use." },
    { q: "Magnesium is found in…", o: ["haemoglobin", "chlorophyll", "bones", "starch"], a: 1, why: "Chlorophyll has a magnesium atom at its centre." }
  ]
},
{
  id: "C24", n: 24, title: "The Chemistry of Cooking", unit: "Everyday chemistry",
  hook: "Why does an egg go white when you fry it, and why does bread rise?",
  demos: [],
  words: "cooking protein denaturation coagulation starch gelatinisation tenderiser papain papaya meat vitamin C baking soda sodium hydrogencarbonate yeast flour gluten pressure cooker baking powder",
  sections: [
    { h: "Why we cook",
      t: "Cooking makes food **tastier and better-looking**, **easier to digest and chew**, and **safer** (heat kills bacteria and parasites)." },
    { h: "What heat does to protein and starch",
      t: "**Proteins** are **denatured** by heat — their shape changes permanently. Then they **coagulate** (set). That's why egg white turns from clear liquid to solid white.\n**Starch** grains in water absorb water and **swell and burst** when heated (**gelatinisation**) — that's how cornmeal porridge and gravy thicken.",
      like: "A protein is like a neatly folded T-shirt. Heat shakes it until it's crumpled — and you can't fold it back. That's denaturation." },
    { h: "Tenderising meat",
      t: "**Mechanical:** pound or mince the meat to break the fibres.\n**Chemical:** marinate with acids (vinegar, lime/lemon juice) or **enzymes** — **papain** from green **pawpaw (papaya)**, bromelain from pineapple. Enzymes break down tough proteins.\n**Slow, moist cooking** (stewing, pressure cooking) also softens tough meat (curry goat!)." },
    { h: "Vitamin C",
      t: "Vitamin C (ascorbic acid) is found in citrus, guava, acerola cherry, peppers and callaloo. It prevents **scurvy**.\nIt is **destroyed by heat**, **dissolves in water**, and is **oxidised by air**. So: cook vegetables quickly in a little water (steam them), don't cut them too early, and don't add **baking soda** to keep greens green — the alkali destroys vitamin C." },
    { h: "Baking and leavening",
      t: "**Flour** contains starch and the proteins that form **gluten** (stretchy, traps gas).\n**Yeast:** ferments sugar → **CO₂** + ethanol; the gas makes dough rise (kneading → fermenting/proofing → baking).\n**Baking soda (NaHCO₃):** heat makes it release CO₂: 2NaHCO₃ → Na₂CO₃ + H₂O + CO₂. Alone it can leave a soapy taste.\n**Baking powder** = baking soda + a dry acid (cream of tartar), so CO₂ forms with less aftertaste.\nIn the oven the gas expands, the gluten and proteins set, and the crust browns." },
    { h: "Pressure cooker",
      t: "A sealed pressure cooker raises the pressure, so water **boils at a higher temperature** (about 120 °C). Food cooks **faster** and saves fuel — great for red peas and tough meat." }
  ],
  quiz: [
    { q: "Egg white turning solid when fried is caused by…", o: ["gelatinisation", "denaturation and coagulation of protein", "fermentation", "oxidation of fat"], a: 1, why: "Heat permanently changes the protein's shape and it sets." },
    { q: "The enzyme in green pawpaw that tenderises meat is…", o: ["amylase", "papain", "pepsin", "yeast"], a: 1, why: "Papain breaks down meat proteins." },
    { q: "Food cooks faster in a pressure cooker because…", o: ["water boils at a higher temperature", "it uses less water", "it is airtight so no germs", "steam is colder"], a: 0, why: "Higher pressure raises the boiling point." },
    { q: "Baking soda makes cakes rise by releasing…", o: ["oxygen", "hydrogen", "carbon dioxide", "steam only"], a: 2, why: "NaHCO₃ decomposes to give CO₂." }
  ]
},
{
  id: "C25", n: 25, title: "Food Preservation", unit: "Everyday chemistry",
  hook: "Before fridges, Jamaicans salted fish and pickled peppers. Here's the chemistry behind it.",
  demos: [],
  words: "food preservation spoilage microorganisms enzymes salting pickling vinegar sugar drying canning bottling refrigeration freezing preservatives sodium benzoate nitrite sulfur dioxide tin can",
  sections: [
    { h: "Why food spoils",
      t: "Food spoils because of **microorganisms** (bacteria, yeasts, moulds), the food's own **enzymes**, **oxidation** by air (fats go rancid), and pests.\nMicrobes need **warmth, moisture, food, and (usually) air** to grow.",
      tip: "Every preservation method takes away at least one thing microbes need, or kills them." },
    { h: "Methods",
      t: "**Salting** (saltfish, salted pork): salt draws water **out** of the food and out of microbes by **osmosis**, so they can't grow.\n**Sugaring** (jams, guava cheese): high sugar works the same way by osmosis.\n**Pickling** (pickled peppers, escoveitch): **vinegar** (ethanoic acid) makes the food too **acidic** for microbes.\n**Drying/smoking:** removes water (dried sorrel, jerked and smoked meat).\n**Refrigerating/freezing:** low temperature slows microbes and enzymes.\n**Canning/bottling:** food is heated to **kill microbes**, then **sealed** so no new ones get in.\n**Chemical preservatives:** sodium benzoate (drinks), sodium nitrite (ham, bacon), sulfur dioxide/sulfites (dried fruit, wine).",
      like: "Salt and vinegar are like security guards: one dries the microbes out, the other makes the place too sour for them." },
    { h: "Salt vs vinegar",
      t: "**Salt** works by **osmosis** (removing water). **Vinegar** works by lowering the **pH** (acid). Both stop microbes growing, but vinegar also adds flavour and keeps more water in the food." },
    { h: "Cans and containers",
      t: "Cans are made of **steel coated with tin** (tin-plate) or aluminium, often lined with plastic lacquer. Tin is **unreactive** and non-toxic, so it protects the steel from rusting and doesn't react with food. **Acidic foods** (fruit juice) could react with exposed iron or aluminium, so a lacquer lining is used. **Dented or bulging cans** should be thrown away." },
    { h: "Dangers of preservatives",
      t: "Some people are **allergic** to sulfites (asthma attacks). **Nitrites** can form cancer-causing nitrosamines if eaten in large amounts. Too much salt raises blood pressure. Labels must list preservatives so people can choose." }
  ],
  quiz: [
    { q: "Salting preserves fish by…", o: ["making it acidic", "removing water by osmosis", "adding oxygen", "heating it"], a: 1, why: "Salt draws water out so microbes can't grow." },
    { q: "Pickling uses…", o: ["sugar", "vinegar", "nitrogen", "baking soda"], a: 1, why: "Vinegar's acid stops microbes growing." },
    { q: "Why are steel cans coated with tin?", o: ["Tin is magnetic", "Tin is unreactive and stops rusting", "Tin is cheaper than steel", "To make them shiny only"], a: 1, why: "Tin protects the steel and doesn't react with food." },
    { q: "Canning preserves food because…", o: ["it removes salt", "heat kills microbes and the seal keeps others out", "it freezes the food", "it adds acid"], a: 1, why: "Sterilise, then seal." }
  ]
},
{
  id: "C26", n: 26, title: "Pollution and Water", unit: "Everyday chemistry",
  hook: "Kingston Harbour, Riverton dump smoke, and acid rain — chemistry explains the problem and the fix.",
  demos: ["ph"],
  words: "environment pollution pollutant air carbon monoxide carbon dioxide sulfur dioxide nitrogen oxides lead CFC ozone methane acid rain greenhouse effect global warming water treatment solid waste biodegradable recycle landfill eutrophication",
  sections: [
    { h: "Air and pollution",
      t: "Clean air is about **78% nitrogen, 21% oxygen**, ~1% argon, 0.04% CO₂.\n**Pollution** is the release of harmful substances (**pollutants**) into the environment." },
    { h: "Main air pollutants",
      t: "**Carbon monoxide (CO):** incomplete burning (car exhausts, generators in closed rooms) — **poisonous**, stops blood carrying oxygen.\n**Carbon dioxide (CO₂):** burning fuels — **greenhouse gas → global warming**.\n**Sulfur dioxide (SO₂):** burning fuels containing sulfur, bauxite/power plants — **acid rain**, breathing problems.\n**Nitrogen oxides (NOₓ):** car engines — acid rain, smog.\n**Lead compounds:** old leaded petrol and paint — damages brain and nerves, especially in children.\n**CFCs:** old fridges and aerosols — destroy the **ozone layer**.\n**Methane:** landfills, cattle — strong greenhouse gas." },
    { h: "Acid rain",
      t: "SO₂ and NO₂ dissolve in rainwater to form **sulfuric and nitric acids** (rain below pH 5.6).\n**Effects:** kills fish and trees, washes nutrients out of soil, corrodes metal and limestone buildings and statues.\n**Prevention:** remove sulfur from fuels, scrubbers in chimneys, **catalytic converters** in cars, use renewable energy.",
      dia: ["ph-scale"] },
    { h: "Water: the amazing solvent",
      t: "Water dissolves more substances than almost anything else, has a high heat capacity (keeps sea temperatures steady), and ice floats (insulating water below).\nBut being a great solvent means it also dissolves pollutants: fertilisers, sewage, detergents and heavy metals. Too many **nitrates and phosphates** cause **eutrophication** — algae bloom, then oxygen runs out and fish die.\n**Hard water** contains dissolved Ca²⁺ and Mg²⁺ (from limestone) — makes scum with soap and scale in kettles." },
    { h: "Treating water for homes",
      t: "1. **Screening** removes large objects.\n2. **Sedimentation / flocculation** — alum makes tiny particles clump and settle.\n3. **Filtration** through sand and gravel.\n4. **Chlorination** — kills bacteria.\n(Some places add fluoride.) At home: boiling also kills germs." },
    { h: "Solid waste",
      t: "**Biodegradable:** food scraps, paper — can be **composted**.\n**Recyclable:** plastic bottles (PET), glass, aluminium cans, paper.\n**Toxic:** batteries, paint, pesticides, electronics — need special disposal.\nMethods: **landfill** (can leak and catch fire), **incineration** (reduces volume, makes energy, but gives fumes), **recycling** and **composting** (best). Remember **Reduce, Reuse, Recycle**." }
  ],
  quiz: [
    { q: "Which gas causes acid rain?", o: ["CO", "SO₂", "O₂", "N₂"], a: 1, why: "SO₂ dissolves in rain to form acids." },
    { q: "Running a generator in a closed room is dangerous because of…", o: ["CO₂", "CO", "O₂", "steam"], a: 1, why: "Carbon monoxide is poisonous and has no smell." },
    { q: "In water treatment, chlorine is added to…", o: ["remove mud", "kill bacteria", "soften water", "add taste"], a: 1, why: "Chlorination disinfects the water." },
    { q: "Too many fertilisers in rivers cause…", o: ["acid rain", "eutrophication", "ozone depletion", "hard water"], a: 1, why: "Nitrates and phosphates feed algae blooms that use up oxygen." }
  ]
},
{
  id: "C27", n: 27, title: "Cleaning Agents", unit: "Everyday chemistry",
  hook: "How does soap grab grease that water alone can't touch?",
  demos: [],
  words: "soap soapless detergent surfactant hydrophilic hydrophobic micelle hard water scum laundering bleach sodium hypochlorite stain removal dry cleaning solvent disinfectant antiseptic toothpaste fluoride pesticide",
  sections: [
    { h: "How soap and detergents work",
      t: "Soap and detergent molecules are **surfactants**. Each has a **water-loving (hydrophilic) head** and a long **grease-loving (hydrophobic) tail**.\nThe tails dig into the grease; the heads stay in the water. Rubbing breaks the grease into tiny droplets surrounded by heads (**micelles**) that rinse away.\nThey also lower the **surface tension** so water wets the cloth better.",
      dia: ["micelle"],
      like: "Picture tiny tadpoles: their tails stick into the oil spot and their heads face the water. They pull the oil off the shirt like a crowd lifting a car." },
    { h: "Soap vs soapless detergent",
      t: "**Soap** is made from fats/oils + NaOH (saponification). It is biodegradable, but forms **scum** in **hard water** (with Ca²⁺ and Mg²⁺).\n**Soapless detergents** are made from **petroleum**. They **don't form scum** in hard water and work in cold water, but some are not biodegradable and contain **phosphates** that cause eutrophication." },
    { h: "Laundry detergents and bleach",
      t: "Laundry powder contains: **surfactant**, **builders** (phosphates/sodium carbonate — soften water), **enzymes** (biological powders — break down protein stains like blood and egg; work best warm, not hot), **optical brighteners**, perfume.\n**Chlorine bleach (sodium hypochlorite, NaOCl)** removes colour by oxidation and kills germs. **Precautions:** never mix with acids or ammonia cleaners (gives toxic chlorine/chloramine gas), use in ventilated areas, don't use on wool, silk or coloured fabrics.\nWool and silk (protein fibres) are damaged by **alkaline** detergents — use mild/neutral ones." },
    { h: "Stains and dry cleaning",
      t: "Match the solvent to the stain: **water** for water-soluble stains; **propanone (acetone/nail polish remover)** for nail polish; **ethanol** for ink/grass; **turpentine/white spirit** for paint; **lemon juice** (acid) for rust stains; enzymes for blood and egg.\n**Dry cleaning** uses an **organic solvent** (e.g. tetrachloroethene) instead of water, so fabrics that shrink or lose shape in water (suits, silk) are cleaned. Effectiveness depends on whether the stain dissolves in the solvent and on temperature." },
    { h: "Other cleaners and personal care",
      t: "**Oven cleaners:** strong alkali (NaOH) turns grease into soap. **Toilet/descalers:** acids remove limescale. **Scouring powders:** abrasives.\n**Disinfectants** kill germs on surfaces (Dettol, bleach); **antiseptics** are milder and safe on skin.\n**Pesticide sprays** kill insects at home — store away from food and children, spray in ventilated rooms.\n**Toothpaste** contains: **fluoride** (strengthens enamel), **abrasive** (calcium carbonate), detergent (foaming), flavour, humectant (keeps it moist). Tooth enamel is attacked by **acids** made when bacteria feed on sugar — brush, floss and use mouthwash." }
  ],
  quiz: [
    { q: "The hydrophobic tail of a soap molecule…", o: ["dissolves in water", "dissolves in grease", "is charged", "forms scum"], a: 1, why: "Hydrophobic = water-hating, so it sticks into grease/oil." },
    { q: "An advantage of soapless detergents is that they…", o: ["are made from fat", "don't form scum in hard water", "are always biodegradable", "contain enzymes"], a: 1, why: "They don't react with Ca²⁺/Mg²⁺ to form scum." },
    { q: "Why must bleach never be mixed with acidic toilet cleaner?", o: ["It stops working", "It gives off poisonous chlorine gas", "It explodes", "It turns blue"], a: 1, why: "Hypochlorite + acid releases chlorine gas." },
    { q: "Fluoride in toothpaste…", o: ["whitens teeth", "strengthens enamel", "kills all bacteria", "makes it foam"], a: 1, why: "It makes enamel more resistant to acid." }
  ]
},
{
  id: "C28", n: 28, title: "Chemistry in the Home: Glass, Clay, Cement and Fibres", unit: "Everyday chemistry",
  hook: "Sand becomes windows, mud becomes pottery, and limestone becomes the concrete in your house.",
  demos: [],
  words: "glass soda-lime borosilicate pyrex clay pottery kaolin cement concrete limestone mortar fibres natural synthetic cotton wool silk nylon polyester dyes mordant acid dye basic dye direct dye",
  sections: [
    { h: "Glass",
      t: "Glass is made by melting **sand (silica, SiO₂)** with other substances.\n**Soda-lime glass** (sand + sodium carbonate + limestone): cheap, easy to shape → windows, bottles, jars. Cracks with sudden temperature change.\n**Borosilicate glass (Pyrex)** (sand + boron oxide): expands very little when heated, so it **resists cracking** → lab glassware, oven dishes." },
    { h: "Clay and pottery",
      t: "Clay is mainly **hydrated aluminium silicates** (e.g. kaolin) — very fine, flat particles. When wet, water lets the plates **slide**, so clay is **plastic** (easy to mould).\nWhen **fired** in a kiln at high temperature, water is driven off and the particles fuse into a hard, rigid, permanent solid. **Glazing** makes it waterproof and shiny." },
    { h: "Cement and concrete",
      t: "**Cement** is made by heating **limestone** with **clay** (and a little gypsum) in a kiln, then grinding it. It contains calcium silicates and aluminates.\nWhen mixed with water, these react and **set hard** (hydration) — this is not just drying!\n**Mortar** = cement + sand + water (holds blocks). **Concrete** = cement + sand + gravel + water. **Reinforced concrete** has steel rods inside for strength (most Jamaican houses).",
      like: "Cement is the glue, sand and gravel are the filling — like rice and peas held together." },
    { h: "Fibres and fabrics",
      t: "**Natural – vegetable (cellulose):** cotton, linen, sisal — absorbent, cool. Damaged by **acids**.\n**Natural – animal (protein):** wool, silk — warm/soft. Damaged by **alkalis** and bleach.\n**Synthetic (polymers from petroleum):** nylon (polyamide), polyester, acrylic — strong, quick-drying, don't crease, but don't absorb sweat and melt when ironed too hot." },
    { h: "Dyeing",
      t: "**Acid dyes** (negative) attach to positive groups on **protein** fibres (wool, silk, nylon).\n**Basic dyes** (positive) attach to acrylic and to protein fibres.\n**Direct dyes** stick straight onto **cotton** without help.\n**Mordant dyes** need a **mordant** — a metal salt (alum, iron or chromium salts) that binds the dye to the fibre so it doesn't wash out. Different mordants give different shades of the same dye.",
      like: "A mordant is like double-sided tape: one side sticks to the cloth, the other to the dye." }
  ],
  quiz: [
    { q: "Why is Pyrex used for lab glassware?", o: ["It is cheap", "It resists cracking when heated", "It is coloured", "It is soft"], a: 1, why: "Borosilicate glass expands very little with heat." },
    { q: "Clay becomes hard and permanent when it is…", o: ["wetted", "fired in a kiln", "frozen", "dyed"], a: 1, why: "Firing removes water and fuses the particles." },
    { q: "Wool and silk are damaged by…", o: ["acids", "alkalis", "water", "cold"], a: 1, why: "They're protein fibres, which alkalis break down." },
    { q: "A mordant is used to…", o: ["bleach the fabric", "fix a dye to the fibre", "soften water", "make cement"], a: 1, why: "It binds the dye so it doesn't wash out." }
  ]
},
{
  id: "C29", n: 29, title: "The Chemistry of Gardening", unit: "Everyday chemistry",
  hook: "Why do farmers in St. Elizabeth add lime to the soil — and why never at the same time as fertiliser?",
  demos: ["ph"],
  words: "soil humus nutrients nitrogen phosphorus potassium NPK fertiliser deficiency lime soil pH ammonium hydroponics pest control biological chemical herbicide manure compost",
  sections: [
    { h: "Soil and humus",
      t: "Soil is made of rock particles (sand, silt, clay), **humus**, water, air and living things.\n**Humus** is decayed plant and animal matter. It **holds water**, holds nutrients, improves **soil structure** (air spaces), feeds soil organisms and slowly releases nutrients." },
    { h: "Essential elements",
      t: "**Major (macro) nutrients:** **N**itrogen, **P**hosphorus, **K** (potassium) — plus calcium, magnesium and sulfur.\n**Trace elements:** iron, zinc, copper, manganese, boron.\n• **N** — leaves and growth; lack → **stunted growth, yellow older leaves**.\n• **P** — roots and flowers; lack → **poor roots, purplish leaves**.\n• **K** — fruits and disease resistance; lack → **yellow/brown leaf edges**, poor fruit.\n• **Mg** — chlorophyll; lack → yellowing between leaf veins.",
      tip: "NPK on a fertiliser bag (e.g. 12-24-12) gives the % of nitrogen, phosphorus (as P₂O₅) and potassium (as K₂O)." },
    { h: "Fertilisers",
      t: "**Natural:** manure, compost, chicken/pen manure, bone meal — add humus too, release nutrients slowly.\n**Artificial:** ammonium nitrate, ammonium sulfate, urea, potassium chloride, superphosphate — soluble and fast-acting, but excess washes into rivers (**eutrophication**).\nNitrogen compounds are especially important in home gardens because plants need lots of nitrogen for green growth (callaloo, pak choi)." },
    { h: "Lime and soil pH",
      t: "Most crops grow best at **pH 6–7**. Acidic soils are improved by adding **lime** (calcium hydroxide, CaO or powdered limestone), which **neutralises** the acid.\n**Never add lime and an ammonium fertiliser together:** the alkaline lime reacts with ammonium salts to release **ammonia gas** — the nitrogen escapes into the air and is wasted.\n2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2H₂O + 2NH₃↑",
      ex: "A farmer limes the field, then waits a few weeks before adding sulfate of ammonia." },
    { h: "Hydroponics",
      t: "**Hydroponics** grows plants **without soil**, with roots in a **nutrient solution** (water + dissolved minerals). Advantages: less space and water, no soil pests or weeds, faster growth, controlled nutrients — popular for lettuce and tomatoes in Jamaica. Disadvantages: setup cost, needs monitoring of pH and nutrients, disease spreads fast in the water." },
    { h: "Pest and weed control",
      t: "**Chemical control:** pesticides and **herbicides** (weed killers) — fast, but can kill helpful insects like bees, pollute water, leave residues on food, and pests can become resistant.\n**Biological control:** use a natural enemy (ladybirds eat aphids; mongoose was brought in for rats — and caused new problems!). Safer for the environment but slower.\n**Herbicides:** selective ones kill broad-leaf weeds but not grass crops; non-selective ones kill all plants. Always follow the label, wear protection, and keep away from rivers." }
  ],
  quiz: [
    { q: "Lime is added to soil to…", o: ["add nitrogen", "neutralise acidity", "kill weeds", "add humus"], a: 1, why: "Lime is a base that raises the pH of acidic soil." },
    { q: "Why not add lime with ammonium sulfate?", o: ["They explode", "Ammonia gas is lost, wasting nitrogen", "The soil gets too acidic", "Lime dissolves"], a: 1, why: "Alkali + ammonium salt → ammonia gas escapes." },
    { q: "Yellow older leaves and stunted growth usually mean a lack of…", o: ["nitrogen", "potassium", "iron", "calcium"], a: 0, why: "Nitrogen deficiency shows as stunted growth and yellowing." },
    { q: "Hydroponics means growing plants…", o: ["in sand", "without soil, in nutrient solution", "only with manure", "in the dark"], a: 1, why: "Roots sit in water with dissolved nutrients." }
  ]
}
];
