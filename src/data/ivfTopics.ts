/**
 * Extra guides for the "IVF, explained simply" page. General UK information, written in plain
 * English. Each guide is split into a few short parts so only one shows at a time.
 */

export type TopicBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "steps"; items: { title: string; text: string }[] }
  /** Rows with a bold name; `match` words mark a row "On your list" when they're in your medicines. */
  | { kind: "rows"; items: { title: string; text: string; tag?: string; dot?: string; match?: string[] }[] }
  | { kind: "note"; text: string; tone?: "warm" | "urgent" };

export interface TopicPart {
  label: string;
  blocks: TopicBlock[];
}

export interface Topic {
  id: string;
  title: string;
  icon: string;
  blurb: string;
  parts: TopicPart[];
}

/** HFEA add-on rating colours (the five-colour system introduced in 2023). */
export const RATING = {
  green: "#5f8a4e",
  yellow: "#d9b440",
  grey: "#9a958c",
  black: "#2b2620",
  red: "#b5474b",
};

export const TOPICS: Topic[] = [
  {
    id: "lab",
    title: "Embryos in the lab, day by day",
    icon: "egg",
    blurb: "What happens after egg collection, and what grades like 4AA mean.",
    parts: [
      {
        label: "Day by day",
        blocks: [
          {
            kind: "steps",
            items: [
              { title: "Day 0 · Collection day", text: "The eggs are checked, and a few hours later they're mixed with sperm (IVF) or each mature egg is injected with one sperm (ICSI)." },
              { title: "Day 1 · Fertilisation check", text: "The embryologist looks for signs each egg has fertilised normally. The clinic usually rings you with how many have. It's normal for not every egg to fertilise." },
              { title: "Days 2 to 3 · Dividing", text: "Embryos split into about 2 to 4 cells on day 2, and 6 to 8 cells on day 3. Some clinics transfer or freeze at this stage." },
              { title: "Day 4 · Morula", text: "The cells squeeze together into a tight ball. The embryos are usually left undisturbed today." },
              { title: "Days 5 to 6 · Blastocyst", text: "A fluid-filled space forms. The inner group of cells becomes the baby, and the outer layer becomes the placenta. Good blastocysts are transferred or frozen." },
            ],
          },
          { kind: "note", tone: "warm", text: "Numbers usually drop each day. This is often called “drop-off”, and it's a normal part of IVF, not something you did wrong." },
        ],
      },
      {
        label: "Grades explained",
        blocks: [
          { kind: "p", text: "Most UK clinics grade blastocysts with a number and two letters, for example 4AA." },
          {
            kind: "rows",
            items: [
              { title: "The number (1 to 6)", text: "How far it has grown. 1 and 2 are early, 3 is a full blastocyst, 4 is expanded, 5 is starting to hatch out of its shell, and 6 has hatched." },
              { title: "First letter (A, B or C)", text: "The inner cell mass, which becomes the baby. A means lots of tightly packed cells, C means very few." },
              { title: "Second letter (A, B or C)", text: "The outer layer (trophectoderm), which becomes the placenta. A means many even cells, C means few." },
            ],
          },
          { kind: "note", tone: "warm", text: "Grades are a guide to how an embryo looks, not a test of its chromosomes. Lots of babies come from B and C grade embryos. Your embryologist can explain yours." },
          { kind: "p", text: "Day 3 embryos are graded differently: by how many cells there are, how even they look, and how much fragmentation (small broken-off pieces) there is." },
        ],
      },
    ],
  },
  {
    id: "medicines",
    title: "Medicines A to Z",
    icon: "pill",
    blurb: "What each IVF medicine does. Ones on your medication list are marked.",
    parts: [
      {
        label: "Growing eggs",
        blocks: [
          {
            kind: "rows",
            items: [
              { title: "Gonal-f, Bemfola, Ovaleap", tag: "Follitropin alfa (FSH)", text: "Daily injections that help several follicles grow at once.", match: ["gonal", "bemfola", "ovaleap", "follitropin"] },
              { title: "Rekovelle", tag: "Follitropin delta (FSH)", text: "Daily injection. The dose is often worked out from your AMH and weight.", match: ["rekovelle"] },
              { title: "Menopur", tag: "Menotrophin (FSH and LH)", text: "Daily injection you mix yourself. Contains two hormones to help follicles grow.", match: ["menopur", "menotrophin"] },
              { title: "Pergoveris", tag: "FSH and LH", text: "A pen with both hormones, sometimes used for people who need extra LH.", match: ["pergoveris"] },
              { title: "Clomifene, letrozole", tag: "Tablets", text: "Used in mild IVF, ovulation induction and some frozen cycles to help one or a few follicles grow.", match: ["clomifene", "clomid", "letrozole"] },
            ],
          },
        ],
      },
      {
        label: "Stopping early release",
        blocks: [
          {
            kind: "rows",
            items: [
              { title: "Cetrotide", tag: "Cetrorelix (antagonist)", text: "Daily injection added part-way through stimulation so the eggs aren't released before collection.", match: ["cetrotide", "cetrorelix"] },
              { title: "Fyremadel", tag: "Ganirelix (antagonist)", text: "A pre-filled daily injection that does the same job as Cetrotide.", match: ["fyremadel", "ganirelix", "orgalutran"] },
              { title: "Buserelin (Suprecur)", tag: "Agonist", text: "Injection or nasal spray that switches off your natural cycle in a long protocol. Also used as a trigger.", match: ["buserelin", "suprecur", "suprefact"] },
              { title: "Gonapeptyl, Prostap", tag: "Triptorelin, leuprorelin (agonist)", text: "Used to switch off your cycle. Gonapeptyl is also used as a trigger to lower OHSS risk.", match: ["gonapeptyl", "triptorelin", "prostap", "leuprorelin", "decapeptyl"] },
              { title: "Provera, dydrogesterone", tag: "Progestogen tablets", text: "Used in PPOS instead of an antagonist injection. Provera is also used to bring on a period.", match: ["provera", "medroxyprogesterone", "dydrogesterone", "duphaston"] },
            ],
          },
        ],
      },
      {
        label: "Trigger",
        blocks: [
          {
            kind: "rows",
            items: [
              { title: "Ovitrelle", tag: "hCG", text: "A one-off injection that finishes ripening the eggs. Collection is about 36 hours later, so the time matters.", match: ["ovitrelle", "hcg", "pregnyl"] },
              { title: "Gonapeptyl or buserelin trigger", tag: "Agonist trigger", text: "Used instead of hCG in an antagonist cycle when there's a risk of OHSS.", match: ["gonapeptyl", "buserelin", "triptorelin"] },
            ],
          },
          { kind: "note", text: "Take your trigger at exactly the time your clinic gives you. If you're running late or think you've made a mistake, ring the clinic straight away." },
        ],
      },
      {
        label: "Lining and support",
        blocks: [
          {
            kind: "rows",
            items: [
              { title: "Progynova, Elleste Solo", tag: "Oestrogen tablets", text: "Build up the womb lining, mainly in medicated frozen cycles.", match: ["progynova", "elleste", "estradiol", "oestrogen"] },
              { title: "Evorel, Sandrena", tag: "Oestrogen patches or gel", text: "Another way to take oestrogen through the skin.", match: ["evorel", "sandrena", "estradot", "oestrogel"] },
              { title: "Cyclogest, Utrogestan", tag: "Progesterone pessaries", text: "Support the lining after egg collection or before a frozen transfer. Used in the vagina or back passage, as your clinic advises.", match: ["cyclogest", "utrogestan", "progesterone"] },
              { title: "Lubion", tag: "Progesterone injection", text: "A daily injection under the skin, instead of or as well as pessaries.", match: ["lubion"] },
              { title: "Crinone", tag: "Progesterone gel", text: "A vaginal gel that does the same job as pessaries.", match: ["crinone"] },
            ],
          },
          { kind: "note", text: "Don't stop oestrogen or progesterone unless your clinic tells you to, even after a negative test." },
        ],
      },
      {
        label: "Other",
        blocks: [
          {
            kind: "rows",
            items: [
              { title: "Folic acid", tag: "Vitamin", text: "400 micrograms a day from before treatment until 12 weeks of pregnancy. Some people need a 5mg dose, for example with a BMI of 30 or more.", match: ["folic"] },
              { title: "Vitamin D", tag: "Vitamin", text: "10 micrograms a day is recommended for everyone in the UK, especially in autumn and winter.", match: ["vitamin d"] },
              { title: "Norethisterone", tag: "Tablets", text: "Used to time or delay a period so treatment can be planned.", match: ["norethisterone"] },
              { title: "Metformin", tag: "Tablets", text: "Sometimes used with PCOS, and to lower the risk of OHSS.", match: ["metformin"] },
              { title: "Cabergoline", tag: "Tablets", text: "Sometimes given after egg collection to lower the risk of OHSS.", match: ["cabergoline", "dostinex"] },
              { title: "Clexane, aspirin, prednisolone", tag: "Prescribed for some people", text: "Blood thinners or steroids, only used for particular medical reasons. Only take these if your clinic or doctor has prescribed them.", match: ["clexane", "enoxaparin", "aspirin", "prednisolone"] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "addons",
    title: "Add-ons: are they worth it?",
    icon: "sparkle",
    blurb: "Extras clinics may offer, and what the evidence says.",
    parts: [
      {
        label: "The ratings",
        blocks: [
          { kind: "p", text: "Add-ons are optional extras, often at extra cost. The HFEA (the UK fertility regulator) rates each one on whether it improves your chance of having a baby." },
          {
            kind: "rows",
            items: [
              { title: "Green", dot: RATING.green, text: "Good-quality studies show it works." },
              { title: "Yellow", dot: RATING.yellow, text: "Some evidence it may help, but more research is needed." },
              { title: "Grey", dot: RATING.grey, text: "Not enough good evidence to say either way." },
              { title: "Black", dot: RATING.black, text: "Studies show it makes no difference." },
              { title: "Red", dot: RATING.red, text: "Studies suggest it may lower your chances, or there are safety concerns." },
            ],
          },
          { kind: "p", text: "Ratings for most patients, at the time of writing:" },
          {
            kind: "rows",
            items: [
              { title: "Elective freeze-all", dot: RATING.yellow, text: "Freezing all embryos and transferring later, rather than fresh." },
              { title: "Endometrial scratch", dot: RATING.yellow, text: "Gently scratching the womb lining before treatment. Rated grey for people with repeated failed implantation." },
              { title: "Assisted hatching", dot: RATING.grey, text: "Making a small opening in the embryo's outer shell." },
              { title: "Intrauterine culture", dot: RATING.grey, text: "Growing embryos inside the womb in a small device for a short time." },
              { title: "Time-lapse imaging", dot: RATING.black, text: "Taking constant photos of embryos as they grow, to help choose one." },
              { title: "PICSI", dot: RATING.black, text: "Choosing sperm for ICSI by how they bind to a gel." },
              { title: "Platelet-rich plasma (PRP)", dot: RATING.red, text: "Using a concentrate from your own blood in the ovaries or womb." },
            ],
          },
          { kind: "note", text: "Ratings change as new research comes out. Check the HFEA website for the latest, and for add-ons not listed here, such as embryo glue, PGT-A and immune tests." },
        ],
      },
      {
        label: "Questions to ask",
        blocks: [
          {
            kind: "list",
            items: [
              "What's the HFEA rating for this, and why do you recommend it for me?",
              "What evidence is there that it helps someone in my situation?",
              "Are there any risks to me or the embryo?",
              "How much does it cost, and is it included in my package?",
              "What would happen if I didn't have it?",
            ],
          },
          { kind: "note", tone: "warm", text: "It's fine to say no. A good clinic won't pressure you, and turning down an add-on won't affect the rest of your care." },
        ],
      },
    ],
  },
  {
    id: "funding",
    title: "NHS funding and going private",
    icon: "scales",
    blurb: "Who can get NHS IVF, and what private treatment costs.",
    parts: [
      {
        label: "NHS",
        blocks: [
          { kind: "p", text: "NICE guidance says women under 40 who have been trying for 2 years should be offered 3 full cycles of IVF, and women aged 40 to 42 should be offered 1 if certain conditions are met." },
          { kind: "p", text: "In England, your local integrated care board (ICB) decides what's actually offered, so it depends on where you live. Many offer fewer cycles than NICE recommends. Scotland, Wales and Northern Ireland set their own rules." },
          {
            kind: "list",
            items: [
              "Common conditions include an age limit, a BMI in a healthy range, not smoking, and not already having a child.",
              "Same-sex couples and solo parents may be asked to self-fund some rounds of IUI first. This depends on your area.",
              "Your GP can refer you, and tell you your local criteria.",
            ],
          },
        ],
      },
      {
        label: "Private",
        blocks: [
          { kind: "p", text: "Clinics advertise very different prices. The basic cycle price usually doesn't include everything." },
          {
            kind: "list",
            items: [
              "Medicines are often extra, and can add £1,000 or more.",
              "Consultations, tests, scans, ICSI, freezing, storage and frozen transfers may all be charged separately.",
              "The HFEA charges a £100 fee for each IVF cycle, which some clinics pass on.",
              "Once everything is added up, one cycle often costs several thousand pounds more than the headline price.",
            ],
          },
          { kind: "note", text: "Ask every clinic for a full, written, personalised cost plan before you start, so you can compare like with like." },
        ],
      },
      {
        label: "Money tips",
        blocks: [
          {
            kind: "list",
            items: [
              "Compare clinics on the HFEA's “Choose a fertility clinic” tool, which shows success rates and patient ratings.",
              "Ask whether you can buy medicines from a home-delivery pharmacy, which can be cheaper.",
              "Multi-cycle and refund packages exist. Read the small print on who qualifies and what's refunded.",
              "Egg sharing can lower the cost for some people. Ask your clinic how it works.",
              "Check whether your employer's health insurance or benefits cover any part of fertility treatment.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "routes",
    title: "Other routes to parenthood",
    icon: "people",
    blurb: "Donor eggs or sperm, two mums, solo parents and surrogacy.",
    parts: [
      {
        label: "Donors",
        blocks: [
          { kind: "p", text: "Donor eggs, sperm or embryos can be used when your own can't be, or when you need sperm or eggs from someone else, such as in a same-sex couple or as a solo parent." },
          {
            kind: "list",
            items: [
              "UK donors can't be paid, but they receive fixed compensation for their time and expenses.",
              "Anyone conceived with a donor at a UK clinic can find out the donor's name and last known address when they turn 18.",
              "Using a licensed UK clinic means the donor has no legal rights or responsibilities for the child.",
              "Clinics offer implications counselling, to help you think through what donation means for your family.",
            ],
          },
          { kind: "note", text: "Using a known donor at home, outside a clinic, can leave the donor as the child's legal parent. Get legal advice first." },
        ],
      },
      {
        label: "Two mums",
        blocks: [
          { kind: "p", text: "Reciprocal IVF (sometimes called shared motherhood) is when one partner's eggs are used, and the other partner carries the pregnancy." },
          {
            kind: "list",
            items: [
              "Both of you are involved: one genetically, one by carrying the baby.",
              "Donor sperm is used, usually from a sperm bank.",
              "If you're married or in a civil partnership, you're both legal parents. If not, you both need to sign the right consent forms at the clinic before treatment.",
              "Some NHS areas fund it, but many don't. Check your local criteria.",
            ],
          },
        ],
      },
      {
        label: "Solo parents",
        blocks: [
          { kind: "p", text: "Many people start a family on their own, using donor sperm with IUI or IVF, or donor eggs." },
          {
            kind: "list",
            items: [
              "You'll be the child's only legal parent.",
              "Clinics will talk to you about your support network, and offer counselling.",
              "Support groups for solo parents by choice can be a great source of advice and friendship.",
            ],
          },
        ],
      },
      {
        label: "Surrogacy",
        blocks: [
          { kind: "p", text: "Surrogacy is legal in the UK, but it must not be commercial. A surrogate can be paid reasonable expenses, but not a fee." },
          {
            kind: "list",
            items: [
              "Usually the surrogate carries an embryo made with IVF using the intended parents' eggs or sperm, or donors. At least one intended parent must be genetically related to the baby.",
              "At birth, the surrogate is the legal mother. The intended parents then apply to court for a parental order, which transfers parenthood to them. Apply within 6 months of the birth.",
              "Surrogacy agreements can't be enforced by law, so trust and good support matter.",
              "Couples and single people can apply for a parental order.",
            ],
          },
          { kind: "note", text: "Non-profit UK surrogacy organisations can help you find and get to know a surrogate. Get legal advice early." },
        ],
      },
    ],
  },
  {
    id: "not-worked",
    title: "If it doesn't work",
    icon: "dove",
    blurb: "What happens next after a negative test or an early loss.",
    parts: [
      {
        label: "Straight after",
        blocks: [
          {
            kind: "list",
            items: [
              "Tell your clinic your result. Keep taking your medicines until they tell you to stop.",
              "A period usually comes within a few days of stopping progesterone. It may be heavier or more painful than usual.",
              "A chemical pregnancy is when a test is positive at first, then the pregnancy stops very early. It's common, and it isn't caused by anything you did.",
              "Give yourselves time. You don't have to decide anything about next steps straight away.",
            ],
          },
          { kind: "note", tone: "urgent", text: "Get urgent help if you have pain on one side of your tummy, pain in the tip of your shoulder, heavy bleeding, or you feel faint. Call 111, or 999 in an emergency." },
        ],
      },
      {
        label: "Follow-up",
        blocks: [
          { kind: "p", text: "Most clinics offer a review appointment to go over the cycle. Questions you might ask:" },
          {
            kind: "list",
            items: [
              "What do you think happened, and is there anything we'd change next time?",
              "Would a different protocol, dose or medicine help?",
              "Are there any tests worth doing before we try again?",
              "Do we have frozen embryos, and what are the next steps for using them?",
              "How long should we wait before the next cycle?",
            ],
          },
        ],
      },
      {
        label: "Looking after yourselves",
        blocks: [
          {
            kind: "list",
            items: [
              "Grief after IVF is real, for both of you. It's okay to feel it in different ways and at different times.",
              "Every licensed UK clinic must offer you counselling. You can ask for it at any point.",
              "Fertility Network UK runs a free support line and support groups.",
              "If you've had a pregnancy loss, Tommy's and the Miscarriage Association offer support.",
              "Taking a break is a choice, not giving up.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "chances",
    title: "What affects your chances",
    icon: "sprout",
    blurb: "What matters most, and what's in your control.",
    parts: [
      {
        label: "Out of your hands",
        blocks: [
          {
            kind: "list",
            items: [
              "Age of the eggs is the biggest single factor. Egg quality falls with age, especially from the mid-30s. If donor eggs are used, it's the donor's age that matters.",
              "The cause of infertility, and how many eggs and good embryos you have.",
              "Whether you've been pregnant before.",
            ],
          },
          { kind: "note", tone: "warm", text: "Stress doesn't cause IVF to fail. If a cycle doesn't work, it is not your fault." },
        ],
      },
      {
        label: "What can help",
        blocks: [
          {
            kind: "list",
            items: [
              "Stop smoking, including for anyone else in your home.",
              "Aim for a healthy weight. Being very over or under weight can lower success rates.",
              "Cut down on alcohol, or stop. The NHS advises no alcohol if you might be pregnant.",
              "Keep caffeine under 200mg a day. That's about 2 mugs of instant coffee.",
              "Take folic acid and vitamin D.",
              "Keep active, eat well and rest when you can. Small, steady habits are enough.",
            ],
          },
        ],
      },
      {
        label: "For sperm",
        blocks: [
          {
            kind: "list",
            items: [
              "Sperm take about 3 months to develop, so changes made now help the sperm used later.",
              "Stop smoking and vaping, and cut down on alcohol.",
              "Keep the testicles cool: avoid hot baths, saunas and laptops on the lap.",
              "Don't use anabolic steroids or testosterone. These can stop sperm being made.",
            ],
          },
        ],
      },
    ],
  },
];
