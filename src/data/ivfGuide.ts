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
  { term: "AMH", meaning: "Anti-Müllerian hormone. A blood test that gives a rough guide to how many eggs you have left. It doesn't measure egg quality." },
  { term: "Antral follicle count (AFC)", meaning: "A scan that counts small follicles in the ovaries at the start of a cycle, to help plan your medication doses." },
  { term: "Baseline scan", meaning: "A scan at the start of treatment to check your ovaries and womb lining before you begin medication." },
  { term: "Blastocyst", meaning: "An embryo that has grown for 5 or 6 days in the lab. It's more developed than a day 3 embryo." },
  { term: "BFP / BFN", meaning: "Community slang for “big fat positive” and “big fat negative” pregnancy tests." },
  { term: "Down-regulation", meaning: "Medication used in some protocols to quieten your natural cycle before stimulation starts." },
  { term: "Embryo grading", meaning: "How embryologists describe an embryo's development and appearance. A guide, not a guarantee either way." },
  { term: "Endometrium (lining)", meaning: "The inner lining of the womb, where an embryo implants." },
  { term: "FET", meaning: "Frozen embryo transfer. An embryo frozen earlier is thawed and transferred in a later cycle." },
  { term: "Follicle", meaning: "A small fluid-filled sac in the ovary where an egg grows." },
  { term: "FSH", meaning: "Follicle-stimulating hormone. The main hormone in most stimulation injections." },
  { term: "hCG", meaning: "The pregnancy hormone that tests look for. It's also used in some trigger injections." },
  { term: "HFEA", meaning: "The Human Fertilisation and Embryology Authority, the UK regulator for fertility clinics." },
  { term: "ICSI", meaning: "Intracytoplasmic sperm injection. A single sperm is injected directly into an egg." },
  { term: "Implantation", meaning: "When an embryo attaches to the womb lining." },
  { term: "Luteal phase support", meaning: "Medication, usually progesterone, that supports the womb lining after transfer." },
  { term: "OHSS", meaning: "Ovarian hyperstimulation syndrome. An over-response to stimulation medication. Contact your clinic urgently if you have severe bloating, pain or breathlessness." },
  { term: "PGT-A", meaning: "Preimplantation genetic testing for aneuploidy. Testing embryos for the wrong number of chromosomes. Ask your clinic whether it's right for you." },
  { term: "Progesterone", meaning: "A hormone that prepares and supports the womb lining. Often given as pessaries, gel or injections." },
  { term: "Protocol", meaning: "Your treatment plan: which medications you take, and when." },
  { term: "Stims", meaning: "Short for stimulation. The injections that help several eggs grow." },
  { term: "Trigger shot", meaning: "A precisely timed injection that finishes maturing the eggs before collection." },
  { term: "Two-week wait (2WW)", meaning: "The time between embryo transfer and your pregnancy test." },
];
