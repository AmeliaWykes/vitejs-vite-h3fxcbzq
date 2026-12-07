export interface GuideStep {
  id: string;
  title: string;
  summary: string;
  duration: string;
  whatHappens: string[];
  howItFeels: string;
  partnerTip: string;
}

/** A general, plain-English overview of a typical IVF cycle in the UK. Clinics' plans vary. */
export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "getting-started",
    title: "Getting started",
    summary: "Tests, a plan with your clinic, and consent forms.",
    duration: "A few weeks",
    whatHappens: [
      "You'll have a consultation and some fertility tests. These often include an AMH blood test and a scan to count follicles (a guide to egg supply), plus a semen analysis.",
      "Your clinic chooses a treatment plan (a “protocol”) and explains your medication and dates.",
      "You'll sign consent forms. Some people take the contraceptive pill for a few weeks to help time the cycle.",
    ],
    howItFeels: "Lots of information, appointments and forms. It's normal to feel both hopeful and overwhelmed.",
    partnerTip: "Go to appointments together if you can, and take notes. A shared list of questions helps.",
  },
  {
    id: "stimulation",
    title: "Stimulation (“stims”)",
    summary: "Daily hormone injections help several eggs grow at once.",
    duration: "About 8–14 days",
    whatHappens: [
      "You inject hormone medication, usually once a day, to encourage several eggs to grow instead of the usual one.",
      "Many plans add a second medication to stop you releasing eggs too early.",
      "Injections are usually small needles in the tummy. The clinic shows you how.",
    ],
    howItFeels: "Bloating, tiredness, tenderness and mood swings are common. Some days are easier than others.",
    partnerTip: "Offer to help with injections, or just be there. Keep the evenings calm and take things off their plate.",
  },
  {
    id: "monitoring",
    title: "Monitoring scans",
    summary: "Regular scans check how the eggs are growing.",
    duration: "Every few days during stims",
    whatHappens: [
      "You'll have internal (vaginal) ultrasound scans, and sometimes blood tests, every few days.",
      "The clinic measures the follicles (small fluid-filled sacs where eggs grow) and may adjust your doses.",
    ],
    howItFeels: "Early starts and waiting for numbers can be stressful. Every body responds differently, so try not to compare.",
    partnerTip: "Help with the logistics: lifts, time off, or simply a coffee waiting afterwards.",
  },
  {
    id: "trigger",
    title: "Trigger injection",
    summary: "One precisely timed injection gets the eggs ready.",
    duration: "One evening",
    whatHappens: [
      "When the follicles are the right size, you take a “trigger” injection at an exact time your clinic gives you.",
      "It finishes maturing the eggs. Egg collection usually happens about 34–36 hours later.",
    ],
    howItFeels: "A big milestone, and often nerve-wracking because the timing matters.",
    partnerTip: "Set two alarms for the trigger time and double-check the dose together.",
  },
  {
    id: "egg-collection",
    title: "Egg collection",
    summary: "A short procedure under sedation to collect the eggs.",
    duration: "About 20–30 minutes, plus recovery",
    whatHappens: [
      "Under sedation, a thin needle guided by ultrasound collects eggs from the follicles.",
      "If a partner's sperm is being used, a sample is usually given the same day.",
      "You'll rest for a few hours and need someone to take you home.",
    ],
    howItFeels: "Cramping, bloating and tiredness afterwards are normal. Contact your clinic straight away if you have severe pain, swelling or breathlessness.",
    partnerTip: "Plan a cosy rest day: hot water bottle, easy food and nothing to organise.",
  },
  {
    id: "fertilisation",
    title: "Fertilisation: IVF or ICSI",
    summary: "Eggs and sperm are brought together in the lab.",
    duration: "Overnight",
    whatHappens: [
      "IVF: eggs and sperm are placed together in a dish to fertilise.",
      "ICSI: a single sperm is injected into each mature egg. It's often used when there are sperm concerns.",
      "The clinic usually calls the next day to tell you how many eggs fertilised.",
    ],
    howItFeels: "The phone call can feel huge. It's common for not every egg to be mature or to fertilise.",
    partnerTip: "Take the call together if you can, whatever the news.",
  },
  {
    id: "embryo-development",
    title: "Embryo development",
    summary: "Embryos grow in the lab for 3 to 6 days.",
    duration: "3–6 days",
    whatHappens: [
      "Embryologists watch the embryos grow. By day 5 or 6, the strongest may become blastocysts.",
      "It's normal for numbers to drop each day as some embryos stop developing.",
      "Good-quality embryos that aren't transferred can be frozen for later.",
    ],
    howItFeels: "Daily updates can be a rollercoaster. Falling numbers are hard, but expected.",
    partnerTip: "Keep each other company for the updates, and plan small distractions in between.",
  },
  {
    id: "transfer",
    title: "Embryo transfer",
    summary: "An embryo is placed in the womb. It's quick and usually painless.",
    duration: "About 15 minutes",
    whatHappens: [
      "A thin, soft tube places the embryo in the womb, guided by an ultrasound scan. Usually there's no sedation.",
      "You may be asked to come with a comfortably full bladder.",
      "In the UK, clinics usually transfer one embryo to keep you and a pregnancy safest.",
      "It can be a fresh transfer (a few days after collection) or a frozen transfer in a later cycle.",
    ],
    howItFeels: "Often surprisingly quick, and very emotional. Some people like to see their embryo on the screen.",
    partnerTip: "Be there, hold hands, and plan a calm afternoon together.",
  },
  {
    id: "two-week-wait",
    title: "The two-week wait",
    summary: "Waiting to find out if the embryo has implanted.",
    duration: "About 9–14 days",
    whatHappens: [
      "You'll usually keep taking progesterone (pessaries, gel or injections) to support the womb lining.",
      "Everyday life is usually fine. Your clinic will tell you about anything to avoid.",
      "Symptoms (or no symptoms) don't reliably tell you either way.",
    ],
    howItFeels: "For many people, the hardest part. Hope and worry can sit side by side.",
    partnerTip: "Plan gentle distractions and check in often. The Two-Week Wait article has ideas.",
  },
  {
    id: "test-day",
    title: "Test day and what's next",
    summary: "A pregnancy test on the date your clinic gives you.",
    duration: "One day",
    whatHappens: [
      "You'll take a home urine test or have a blood test, on the exact date your clinic gives you.",
      "If it's positive, the clinic usually books an early scan a few weeks later.",
      "If it's negative, you'll stop medication when the clinic says, and have a follow-up appointment to talk about next steps.",
    ],
    howItFeels: "Whatever the result, it's a lot. It's okay to grieve, celebrate cautiously, or feel numb.",
    partnerTip: "Plan to be together on test day, and have nothing else planned afterwards.",
  },
];

/** A frozen embryo transfer (FET) cycle: no stimulation or egg collection. */
export const FET_GUIDE_STEPS: GuideStep[] = [
  {
    id: "fet-start",
    title: "Planning your frozen transfer",
    summary: "Choosing which embryo, and how your cycle will be timed.",
    duration: "A week or two",
    whatHappens: [
      "You'll talk to your clinic about which embryo to use, and sign or update consent forms.",
      "Your clinic chooses either a natural cycle (following your own ovulation) or a medicated cycle (using hormones to control timing).",
      "You'll usually call the clinic on day 1 of your period to start.",
    ],
    howItFeels: "It can feel calmer than a fresh cycle, but hope and nerves can still run high.",
    partnerTip: "Learn the plan together and pop the key dates in both your calendars.",
  },
  {
    id: "fet-lining",
    title: "Preparing the lining",
    summary: "Getting the womb lining thick and ready for an embryo.",
    duration: "About 2 weeks",
    whatHappens: [
      "In a medicated cycle, you'll take oestrogen, usually tablets, patches or gel, to thicken the lining. Some people have a down-regulation injection first.",
      "In a natural cycle, you'll track ovulation with tests or scans instead, and may not need oestrogen at all.",
    ],
    howItFeels: "Oestrogen can bring headaches, tiredness or mood swings for some people.",
    partnerTip: "Help with reminders for tablets or patches, and go easy on busy plans.",
  },
  {
    id: "fet-scan",
    title: "Lining scan",
    summary: "A scan checks the lining is thick enough.",
    duration: "One or two visits",
    whatHappens: [
      "An internal ultrasound measures the lining. Clinics often look for around 7 to 8mm or more, with a healthy pattern.",
      "If it's ready, your clinic sets your transfer date. If not, they may adjust your medication and scan again.",
    ],
    howItFeels: "Waiting for the measurement can feel tense. A thinner lining is common and often just needs more time.",
    partnerTip: "Come to the scan if you can, or be on hand for the news afterwards.",
  },
  {
    id: "fet-progesterone",
    title: "Progesterone",
    summary: "Gets the lining ready to welcome the embryo.",
    duration: "A few days before transfer",
    whatHappens: [
      "In a medicated cycle, progesterone starts a set number of days before transfer, timed to match your embryo's age.",
      "It's usually pessaries or gel, and sometimes injections. You'll keep taking it after transfer.",
    ],
    howItFeels: "Progesterone can cause bloating, tiredness and sore breasts, a bit like before a period.",
    partnerTip: "Set a shared alarm for doses. Timing really matters now.",
  },
  {
    id: "fet-transfer",
    title: "Thaw and transfer",
    summary: "The embryo is thawed and placed in the womb.",
    duration: "About 15 minutes",
    whatHappens: [
      "The lab thaws your embryo that morning and checks it's doing well before transfer.",
      "The transfer itself is just like a fresh one: a thin, soft tube guided by an ultrasound scan, usually with no sedation.",
      "You may be asked to come with a comfortably full bladder.",
    ],
    howItFeels: "Quick, and often very emotional. Some people like to see their embryo on the screen.",
    partnerTip: "Be there, hold hands, and plan a calm afternoon together.",
  },
  {
    id: "fet-tww",
    title: "The two-week wait",
    summary: "Waiting to find out if the embryo has implanted.",
    duration: "About 9–14 days",
    whatHappens: [
      "You'll carry on with your oestrogen and progesterone exactly as your clinic says. Don't stop them early.",
      "Everyday life is usually fine. Your clinic will tell you about anything to avoid.",
      "Symptoms (or no symptoms) don't reliably tell you either way.",
    ],
    howItFeels: "For many people, the hardest part. Hope and worry can sit side by side.",
    partnerTip: "Plan gentle distractions and check in often. The Two-Week Wait article has ideas.",
  },
  {
    id: "fet-test",
    title: "Test day and what's next",
    summary: "A pregnancy test on the date your clinic gives you.",
    duration: "One day",
    whatHappens: [
      "You'll take a home urine test or have a blood test, on the exact date your clinic gives you.",
      "If it's positive, you'll usually keep taking your medication for some weeks, and the clinic books an early scan.",
      "If it's negative, you'll stop medication when the clinic says, and have a follow-up to talk about next steps.",
    ],
    howItFeels: "Whatever the result, it's a lot. It's okay to grieve, celebrate cautiously, or feel numb.",
    partnerTip: "Plan to be together on test day, and have nothing else planned afterwards.",
  },
];

export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: "Agonist", meaning: "A medicine (such as buserelin) used in long and flare protocols. It first boosts, then switches off, your natural hormones so eggs aren't released too early." },
  { term: "AMH", meaning: "Anti-Müllerian hormone. A blood test that gives a rough guide to how many eggs you have left. It doesn't measure egg quality." },
  { term: "Antagonist", meaning: "A daily injection (such as Cetrotide or Fyremadel) added part-way through stimulation to stop your body releasing the eggs too early." },
  { term: "Antral follicle count (AFC)", meaning: "A scan that counts small follicles in the ovaries at the start of a cycle, to help plan your medication doses." },
  { term: "Baseline scan", meaning: "A scan at the start of treatment to check your ovaries and womb lining before you begin medication." },
  { term: "Blastocyst", meaning: "An embryo that has grown for 5 or 6 days in the lab. It's more developed than a day 3 embryo." },
  { term: "BFP / BFN", meaning: "Community slang for “big fat positive” and “big fat negative” pregnancy tests." },
  { term: "Down-regulation", meaning: "Medication used in some protocols to quieten your natural cycle before stimulation starts." },
  { term: "Embryo grading", meaning: "How embryologists describe an embryo's development and appearance. A guide, not a guarantee either way." },
  { term: "Endometrium (lining)", meaning: "The inner lining of the womb, where an embryo implants." },
  { term: "FET", meaning: "Frozen embryo transfer. An embryo frozen earlier is thawed and transferred in a later cycle." },
  { term: "Freeze-all", meaning: "When all good embryos are frozen and none are put back fresh. Used to lower OHSS risk, after PGT-A testing, or with PPOS." },
  { term: "Follicle", meaning: "A small fluid-filled sac in the ovary where an egg grows." },
  { term: "FSH", meaning: "Follicle-stimulating hormone. The main hormone in most stimulation injections." },
  { term: "hCG", meaning: "The pregnancy hormone that tests look for. It's also used in some trigger injections." },
  { term: "HFEA", meaning: "The Human Fertilisation and Embryology Authority, the UK regulator for fertility clinics." },
  { term: "ICSI", meaning: "Intracytoplasmic sperm injection. A single sperm is injected directly into an egg." },
  { term: "Implantation", meaning: "When an embryo attaches to the womb lining." },
  { term: "Luteal phase support", meaning: "Medication, usually progesterone, that supports the womb lining after transfer." },
  { term: "OHSS", meaning: "Ovarian hyperstimulation syndrome. An over-response to stimulation medication. Contact your clinic urgently if you have severe bloating, pain or breathlessness." },
  { term: "PPOS", meaning: "Progestin-primed ovarian stimulation. Progestogen tablets are used instead of an antagonist injection to stop early ovulation, and embryos are frozen." },
  { term: "PGT-A", meaning: "Preimplantation genetic testing for aneuploidy. Testing embryos for the wrong number of chromosomes. Ask your clinic whether it's right for you." },
  { term: "Progesterone", meaning: "A hormone that prepares and supports the womb lining. Often given as pessaries, gel or injections." },
  { term: "Protocol", meaning: "Your treatment plan: which medications you take, and when." },
  { term: "Stims", meaning: "Short for stimulation. The injections that help several eggs grow." },
  { term: "Trigger shot", meaning: "A precisely timed injection that finishes maturing the eggs before collection." },
  { term: "Two-week wait (2WW)", meaning: "The time between embryo transfer and your pregnancy test." },
];

export interface Protocol {
  /** Matches the protocol names in About me, so "yours" can be marked. */
  name: string;
  alsoCalled?: string;
  summary: string;
  length: string;
  howItWorks: string[];
  oftenUsedFor: string;
  medicines: string;
  goodToKnow: string;
}

/** The main stimulation protocols used for a fresh IVF cycle in the UK. */
export const FRESH_PROTOCOLS: Protocol[] = [
  {
    name: "Antagonist protocol",
    alsoCalled: "Short protocol",
    summary: "The most common protocol in the UK. Shorter, with fewer injections overall.",
    length: "About 2 weeks of injections",
    howItWorks: [
      "Stimulation injections start on day 2 or 3 of your period, to help several follicles grow at once.",
      "After about 5 or 6 days, a second daily injection (the “antagonist”) is added. It stops your body releasing the eggs too early.",
      "When enough follicles are a good size, you have a trigger injection, and egg collection is about 36 hours later.",
    ],
    oftenUsedFor: "Most people, including anyone at higher risk of OHSS (over-response), because it can use a trigger that lowers that risk.",
    medicines: "Gonal-f, Menopur, Rekovelle or Bemfola for stimulation. Cetrotide or Fyremadel (ganirelix) as the antagonist. Ovitrelle, or Gonapeptyl or buserelin, as the trigger.",
    goodToKnow: "No “switching off” phase first, so you're less likely to get menopause-like side effects. Timing depends on your period, so the start date can't always be planned far ahead.",
  },
  {
    name: "Long agonist protocol",
    alsoCalled: "Long protocol, down-regulation",
    summary: "Your natural cycle is switched off first, then stimulation starts.",
    length: "About 4 to 6 weeks in total",
    howItWorks: [
      "Around day 21 of the cycle before treatment, you start a medicine that quietens your natural hormones (“down-regulation”). This is a daily injection or nasal spray.",
      "After about 2 weeks, a scan or blood test checks you're “switched off”. Your period usually comes during this time.",
      "Stimulation injections are then added, and you carry on with both until the trigger injection.",
    ],
    oftenUsedFor: "People with endometriosis or PCOS, or when the clinic wants tight control over timing.",
    medicines: "Buserelin (Suprecur) injections or nasal spray, Gonapeptyl or Prostap for down-regulation. Then Gonal-f, Menopur or similar for stimulation.",
    goodToKnow: "The switching-off phase can cause hot flushes, headaches, low mood and poor sleep for a couple of weeks. This is normal and settles once stimulation starts.",
  },
  {
    name: "Short agonist / flare protocol",
    alsoCalled: "Flare protocol",
    summary: "Uses the first “flare” of hormones from an agonist to give the ovaries an extra boost.",
    length: "About 2 weeks of injections",
    howItWorks: [
      "The agonist (the same kind of medicine as the long protocol) starts on day 1 or 2 of your period, alongside stimulation injections.",
      "At first it causes a short surge of your own hormones (the “flare”), which adds to the stimulation. After a few days it stops early ovulation instead.",
      "Then the trigger injection and egg collection, as with other protocols.",
    ],
    oftenUsedFor: "People expected to have a lower response, for example a low AMH or few eggs in an earlier round.",
    medicines: "Buserelin or similar from the start, with Menopur, Gonal-f or similar.",
    goodToKnow: "Less common now in the UK, but some clinics still choose it for low responders.",
  },
  {
    name: "Progestin-primed (PPOS)",
    summary: "Uses daily progestogen tablets, instead of an extra injection, to stop early ovulation.",
    length: "About 2 weeks",
    howItWorks: [
      "Stimulation injections start at the beginning of your period, together with daily progestogen tablets.",
      "The tablets stop the eggs being released too early, so you don't need the antagonist injection.",
      "Because the tablets affect the womb lining, all embryos are frozen and put back in a later frozen transfer.",
    ],
    oftenUsedFor: "Egg freezing, embryo banking, PGT-A testing, or when a freeze-all is planned anyway.",
    medicines: "Medroxyprogesterone (Provera) or dydrogesterone tablets, with Gonal-f, Menopur or similar.",
    goodToKnow: "Fewer injections, and often cheaper. There's no fresh transfer, so the wait to transfer is longer.",
  },
  {
    name: "Mild stimulation",
    alsoCalled: "Mild IVF, low-stimulation",
    summary: "Lower doses of medicine for fewer, but often good-quality, eggs.",
    length: "About 1 to 2 weeks",
    howItWorks: [
      "Lower doses of stimulation injections, sometimes with tablets such as clomifene or letrozole.",
      "An antagonist injection is usually added to stop early ovulation.",
      "Fewer eggs are expected, often 2 to 7.",
    ],
    oftenUsedFor: "People at high risk of OHSS, people who respond poorly to high doses, or anyone wanting a gentler cycle.",
    medicines: "Clomifene or letrozole tablets, plus lower doses of Menopur, Gonal-f or similar.",
    goodToKnow: "Fewer side effects and less medication, but there may be fewer embryos to freeze for later.",
  },
  {
    name: "Natural-cycle IVF",
    alsoCalled: "Natural or modified natural IVF",
    summary: "Little or no stimulation. The one egg your body grows that month is collected.",
    length: "One natural cycle",
    howItWorks: [
      "Your clinic tracks your natural cycle with scans and blood tests.",
      "In “modified natural” IVF, a small amount of medicine may be used, plus a trigger injection to time collection.",
      "Usually one egg is collected.",
    ],
    oftenUsedFor: "People who can't or prefer not to take fertility drugs, or who respond very poorly to stimulation.",
    medicines: "None, or a trigger injection such as Ovitrelle, sometimes with a small dose of stimulation.",
    goodToKnow: "Gentle on the body, but success per cycle is lower, and collection can be cancelled if the egg is released early.",
  },
  {
    name: "DuoStim",
    alsoCalled: "Double stimulation",
    summary: "Two stimulations and two egg collections in the same cycle.",
    length: "About 4 weeks",
    howItWorks: [
      "A first stimulation and egg collection, as usual.",
      "A few days later, a second stimulation starts straight away, followed by a second collection.",
      "All embryos are frozen for a later transfer.",
    ],
    oftenUsedFor: "Collecting more eggs quickly, for example before cancer treatment or with a low egg supply.",
    medicines: "The same stimulation medicines, twice, often with progestogen tablets or an antagonist.",
    goodToKnow: "Mostly offered privately. The HFEA says there isn't yet strong evidence it improves birth rates.",
  },
];

/** The main ways a frozen embryo transfer is prepared. */
export const FROZEN_PROTOCOLS: Protocol[] = [
  {
    name: "Natural cycle",
    alsoCalled: "Natural FET",
    summary: "Your own cycle prepares the womb lining, and the transfer is timed around when you ovulate.",
    length: "One natural cycle, about 2 to 3 weeks to transfer",
    howItWorks: [
      "You have scans, blood tests or ovulation tests to see when you ovulate.",
      "The embryo is thawed and transferred a set number of days after ovulation (about 5 days for a blastocyst).",
      "Some clinics add progesterone afterwards to support the lining.",
    ],
    oftenUsedFor: "People with regular periods who ovulate on their own.",
    medicines: "Often none, or progesterone after ovulation (Cyclogest or Utrogestan pessaries).",
    goodToKnow: "Few or no medicines. Dates depend on your body, so you may need to be flexible, and the cycle can be cancelled if ovulation isn't clear.",
  },
  {
    name: "Modified natural cycle",
    alsoCalled: "Modified natural FET",
    summary: "A natural cycle, but with a trigger injection so the timing is more certain.",
    length: "About 2 to 3 weeks to transfer",
    howItWorks: [
      "Scans track the follicle growing in your own cycle.",
      "When it's ready, a trigger injection makes you ovulate at a known time.",
      "The transfer is booked a set number of days after the trigger, usually with progesterone support.",
    ],
    oftenUsedFor: "People with regular cycles, when the clinic wants more control over the date.",
    medicines: "A trigger such as Ovitrelle, then often progesterone pessaries.",
    goodToKnow: "A middle ground: still mostly your own hormones, but easier to plan around.",
  },
  {
    name: "Medicated / programmed cycle",
    alsoCalled: "Medicated FET, HRT cycle",
    summary: "Medicines build up the womb lining, so the date can be planned in advance.",
    length: "About 3 to 5 weeks",
    howItWorks: [
      "From the start of your period, you take oestrogen tablets, patches or gel to thicken the lining. Some clinics switch off your cycle first.",
      "After about 2 weeks, a scan checks the lining. Once it's ready, progesterone is added.",
      "The transfer is booked a set number of days after starting progesterone (about 5 or 6 for a blastocyst). If you get a positive test, the medicines usually carry on until around 10 to 12 weeks of pregnancy.",
    ],
    oftenUsedFor: "Irregular periods, PCOS, or when the date needs to be planned ahead.",
    medicines: "Progynova or Elleste Solo tablets, Evorel patches or Sandrena gel for oestrogen. Cyclogest or Utrogestan pessaries, Lubion injections or Crinone gel for progesterone.",
    goodToKnow: "Easy to plan, but more medicine for longer. Don't stop oestrogen or progesterone without speaking to your clinic.",
  },
  {
    name: "Stimulated cycle",
    alsoCalled: "Letrozole or ovulation-induction FET",
    summary: "A small amount of medicine helps you ovulate, then the transfer is timed around it.",
    length: "About 2 to 3 weeks to transfer",
    howItWorks: [
      "Tablets such as letrozole, or low-dose injections, help one follicle grow.",
      "Scans track it, and a trigger injection may be used to time ovulation.",
      "The transfer follows a set number of days after ovulation, often with progesterone support.",
    ],
    oftenUsedFor: "People with irregular or no ovulation, such as with PCOS, who'd prefer not to have a fully medicated cycle.",
    medicines: "Letrozole tablets, sometimes with a trigger such as Ovitrelle, then progesterone.",
    goodToKnow: "Your body makes its own hormones after ovulation, so less medicine is needed than in a medicated cycle.",
  },
];
