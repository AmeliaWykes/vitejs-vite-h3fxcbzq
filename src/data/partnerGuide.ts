/**
 * The stage-by-stage guide for the person supporting someone through treatment.
 * Practical and emotional support only: nothing here is medical advice, and it
 * never suggests what treatment choices to make. "{n}" is replaced with the name
 * of the person having treatment.
 */
export interface GuideStage {
  /** Short name shown in the guide. */
  title: string;
  happening: string;
  feel: string;
  help: string[];
  /** Only shown when a partner's sperm is part of the plan. */
  sampleTip?: string;
  trySaying: string;
  maybeAvoid: string;
}

const WAIT: GuideStage = {
  title: "The two-week wait",
  happening:
    "The days between the transfer or IUI and the test date. Nothing to do but wait, and medication can cause symptoms that feel like early pregnancy or a period on its way.",
  feel: "For lots of people this is the hardest part. {n} might go from hopeful to convinced it hasn't worked, sometimes in the same hour.",
  help: [
    "Plan small things to look forward to: a walk, a film, a takeaway, a visit.",
    "Check in each day, but you don't have to fill every silence.",
    "Try not to read meaning into every twinge together. Nobody can tell yet.",
    "Talk about test day before it comes: when, where, and who'll be there. The clinic gives you the date.",
  ],
  trySaying: "However this goes, we'll get through it together.",
  maybeAvoid: "Do you feel pregnant?",
};

const RECOVERY: GuideStage = {
  title: "After a cycle",
  happening: "The time after a round of treatment, whatever the result. Bodies need time to settle, and so do feelings.",
  feel: "{n} might feel grief, relief, numbness, or all of these. You might be grieving too, and that's okay.",
  help: [
    "Make room for whatever {n} feels, without trying to fix it.",
    "Don't rush into talking about next steps. Let {n} lead on when.",
    "Take care of the everyday stuff so there's space to rest.",
    "Look after yourself as well. Your clinic offers counselling, and it's for both of you.",
  ],
  trySaying: "I'm here. Take all the time you need.",
  maybeAvoid: "At least we can try again.",
};

const STAGES: Record<string, GuideStage> = {
  Preparing: {
    title: "Getting ready",
    happening:
      "Tests, consultations, consent forms and planning. Some people start medication now, ready for the cycle ahead.",
    feel: "{n} might feel hopeful, impatient, or swamped by information and appointments.",
    help: [
      "Come to the appointments you can, and write down questions together beforehand.",
      "Take on some of the admin: forms, bookings, keeping track of costs.",
      "Learn the plan too, so {n} isn't the only one holding it all.",
      "Keep normal life going. Plan a date night that isn't about treatment.",
    ],
    trySaying: "We're a team in this. What can I take off your plate?",
    maybeAvoid: "Just relax and it'll happen.",
  },
  Stimulation: {
    title: "Stims (stimulation)",
    happening:
      "Daily hormone injections for around one to two weeks, with regular scans to see how things are growing.",
    feel: "Hormones can bring tiredness, bloating and big feelings. Scan days can feel like exams.",
    help: [
      "Offer to help with injections, or just keep {n} company. There's a step-by-step helper on the Medication page.",
      "Take over cooking and chores where you can.",
      "Make comfort easy: loose clothes, a hot water bottle, early nights.",
      "Come to scans if you can, or be on the phone straight after.",
    ],
    trySaying: "You're doing so well. How are you feeling about the next scan?",
    maybeAvoid: "Comparing numbers with anyone else's.",
  },
  "Egg collection": {
    title: "Egg collection",
    happening:
      "A short procedure, usually under sedation. {n} will need someone to take them home and stay with them afterwards.",
    feel: "Nervous beforehand, sore and tired after, and the egg count can bring big emotions either way.",
    help: [
      "Sort the journey there and back, and clear your day.",
      "Get the sofa ready: blanket, snacks, drinks, something easy to watch.",
      "Follow the clinic's aftercare advice together.",
      "Be there when the clinic calls with updates.",
    ],
    sampleTip: "If your sample is needed on the day, check the clinic's instructions the night before.",
    trySaying: "I'm so proud of you. Rest, I've got everything else.",
    maybeAvoid: "Is that a good number?",
  },
  Fertilisation: {
    title: "Embryos (fertilisation)",
    happening:
      "The embryologist calls with updates over the next few days. It's normal for the numbers to go down each day, but it can still be hard to hear.",
    feel: "Waiting for the phone to ring is stressful. Each call can feel like a big moment.",
    help: [
      "Try to be together for the calls, or ring {n} straight after.",
      "Avoid looking up statistics at each other. Every clinic and every cycle is different.",
      "Plan easy distractions between calls.",
    ],
    trySaying: "Whatever today's update is, we'll take it together.",
    maybeAvoid: "Why are there fewer than yesterday?",
  },
  "Fresh embryo transfer": {
    title: "Embryo transfer",
    happening: "A quick procedure, often a few days after collection, where an embryo is placed in the womb. Many clinics are happy for partners to come in.",
    feel: "Excited, scared and hopeful all at once. It can feel like a big step after a lot of waiting.",
    help: [
      "Come along if you can, and ask the clinic if you can be in the room.",
      "Keep the rest of the day calm and easy.",
      "Follow the clinic's aftercare advice together.",
      "Mark the moment if {n} wants to: a photo, a note, a nice meal.",
    ],
    trySaying: "Whatever happens next, today was a big day and you did it.",
    maybeAvoid: "Make sure you don't do anything wrong now.",
  },
  "Frozen embryo transfer": {
    title: "Frozen embryo transfer",
    happening:
      "Getting ready for a frozen transfer can take a few weeks of medication and scans, then the transfer itself is quick. Many clinics are happy for partners to come in.",
    feel: "Waiting for the go-ahead can be frustrating. The day itself is often full of hope and nerves.",
    help: [
      "Help keep track of medication and appointments. Reminders in the app can help.",
      "Come to the transfer if you can.",
      "Keep transfer day calm, and follow the clinic's aftercare advice together.",
      "Plan something gentle for the days after.",
    ],
    trySaying: "We've got this, one step at a time.",
    maybeAvoid: "It's only a frozen one.",
  },
  "Two-week wait": WAIT,
  Recovery: RECOVERY,
  "IUI preparing": {
    title: "Getting ready for IUI",
    happening: "Tests, tracking the cycle and planning. Some people take medication to help an egg develop.",
    feel: "{n} might feel hopeful, impatient, or tired of things being timed and tracked.",
    help: [
      "Come to the appointments you can.",
      "Share the admin and keep track of dates together.",
      "Keep some time each week that's nothing to do with treatment.",
    ],
    trySaying: "What would make this week easier for you?",
    maybeAvoid: "Just relax and it'll happen.",
  },
  Monitoring: {
    title: "Monitoring",
    happening: "Scans and sometimes medication to see when an egg is nearly ready, then a trigger injection to time the IUI.",
    feel: "Scans can feel like waiting for a verdict, and plans can change at short notice.",
    help: [
      "Be flexible with your diary for short-notice appointments.",
      "Offer to help with any injections, or just keep {n} company.",
      "Take over cooking and chores where you can.",
    ],
    trySaying: "However the scan goes, I'm with you.",
    maybeAvoid: "Comparing with anyone else's cycle.",
  },
  Insemination: {
    title: "IUI day",
    happening: "A quick procedure at the clinic, often a bit like a smear test. Many clinics are happy for partners to come in.",
    feel: "Hopeful and a bit nervous. It can feel strange for such a big moment to be so quick.",
    help: [
      "Come along if you can.",
      "Keep the rest of the day easy, and do something nice together.",
      "Follow the clinic's advice for afterwards together.",
    ],
    sampleTip: "If your sample is needed on the day, check the clinic's instructions the night before.",
    trySaying: "Today was a big step. I'm proud of us.",
    maybeAvoid: "Make sure you don't do anything wrong now.",
  },
};

/** When no stage has been chosen (or it isn't shared). */
export const GENERAL_STAGE: GuideStage = {
  title: "Supporting someone through treatment",
  happening: "Fertility treatment comes in stages, each with its own ups and downs. When {n} picks their stage in the app, this guide follows along.",
  feel: "It's common to feel helpless as the supporter. Being there, steadily, matters more than having the right words.",
  help: [
    "Ask {n} what helps, rather than guessing.",
    "Share the practical load: appointments, admin, meals.",
    "Check in on how {n} is feeling, not just how treatment is going.",
    "Look after yourself too.",
  ],
  trySaying: "What would help most this week?",
  maybeAvoid: "Everything happens for a reason.",
};

export function guideFor(stage?: string): GuideStage {
  return (stage && STAGES[stage]) || GENERAL_STAGE;
}

/** Each stage once, in order, for the treatment type. */
export function guideStagesFor(order: string[]): { stage: string; guide: GuideStage }[] {
  return order.filter((s) => STAGES[s]).map((stage) => ({ stage, guide: STAGES[stage] }));
}

export const fillName = (text: string, name: string) => text.replace(/\{n\}/g, name);
