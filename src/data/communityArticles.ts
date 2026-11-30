export interface ArticleSection {
  heading?: string;
  paragraphs?: string[];
  list?: string[];
}

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  sections: ArticleSection[];
}

export const communityArticles: Article[] = [
  {
    id: "injection-tips",
    title: "Injection Tips",
    subtitle: "Simple guidance to make injections feel a little easier.",
    image: "https://images.pexels.com/photos/4046950/pexels-photo-4046950.jpeg",
    sections: [
      {
        heading: "Before You Begin",
        paragraphs: [
          "Take your medication out of the fridge about 20–30 minutes before your injection, if your clinic allows it. Cold medication can sting more going in, and letting it reach room temperature often makes things a little gentler.",
          "Set yourself up somewhere calm — a clean, well-lit spot with everything laid out: your medication, a fresh needle, an alcohol wipe, and a sharps bin within reach.",
        ],
      },
      {
        heading: "During the Injection",
        list: [
          "Rotate injection sites (left and right sides of your abdomen, or thighs if advised) to avoid soreness building up in one spot.",
          "Pinch the skin gently and insert the needle at the angle your clinic recommended — a quick, confident motion usually hurts less than a slow one.",
          "Breathe out slowly as you inject. It can help your body relax.",
          "If you're nervous about needles, ask a partner, friend, or family member to help, or watch a short video from your clinic beforehand.",
        ],
      },
      {
        heading: "Afterwards",
        paragraphs: [
          "A little redness, bruising, or stinging afterwards is normal. A warm compress can ease soreness, and ice beforehand can numb the area if you're sensitive.",
          "Dispose of needles safely in a sharps container, and keep track of which medications you've taken — a simple checklist or app log can take the mental load off.",
        ],
      },
      {
        heading: "Be Kind to Yourself",
        paragraphs: [
          "However you get through this part of your journey — teary, matter-of-fact, needing help, or doing it solo — it's okay. You're doing something hard, every single day, and that deserves recognition.",
        ],
      },
    ],
  },
  {
    id: "two-week-wait",
    title: "Coping with the Two-Week Wait",
    subtitle: "Gentle ways to move through one of the hardest parts of the process.",
    image: "https://images.pexels.com/photos/14426300/pexels-photo-14426300.jpeg",
    sections: [
      {
        heading: "Why It Feels So Hard",
        paragraphs: [
          "The two-week wait can feel like holding your breath for fourteen days straight. There's no test, no scan, no answer — just time, and the thoughts that fill it. It's completely normal for this to feel harder than the physical parts of treatment.",
        ],
      },
      {
        heading: "Things That Might Help",
        list: [
          "Keep gently busy. Light distractions — a favourite show, a book, a slow walk — won't change the outcome, but they can soften the waiting.",
          "Limit symptom-spotting where you can. Early symptoms (or the lack of them) don't reliably predict the result, even though it's hard not to analyse every twinge.",
          "Hold off on home testing before your clinic's recommended date, if you can. Early tests can give false results and add extra worry.",
          "Let yourself rest. Low mood, tiredness, and irritability during this time are common — treat yourself the way you'd treat a friend going through it.",
        ],
      },
      {
        heading: "It's Okay to Feel Both",
        paragraphs: [
          "Hope and fear can sit side by side during this wait — you don't need to choose one. Whatever you're feeling on any given day, it doesn't mean you're doing this wrong.",
          "If you have support — a partner, friend, therapist, or online community — lean on it. You don't have to carry these two weeks alone.",
        ],
      },
    ],
  },
  {
    id: "family-friends",
    title: "Talking to Family & Friends",
    subtitle: "How to share (or not share) your journey, on your terms.",
    image: "https://images.pexels.com/photos/6764091/pexels-photo-6764091.jpeg",
    sections: [
      {
        heading: "There's No Right Way to Share",
        paragraphs: [
          "Some people find comfort in telling loved ones everything, step by step. Others prefer to keep it private, sharing only a little, or nothing at all. Both are completely valid — this is your story to tell however feels right for you.",
        ],
      },
      {
        heading: "Deciding What to Share",
        list: [
          "Decide in advance what you're comfortable discussing — the diagnosis, the process, the timeline, or none of it — and it's fine to change your mind as you go.",
          "You don't owe anyone details, even people who are close to you or mean well.",
          "Consider agreeing on a shared approach with your partner, so you're not caught off guard by different answers.",
        ],
      },
      {
        heading: "Handling Questions (and Comments)",
        paragraphs: [
          "Well-meaning friends and family sometimes ask invasive questions or offer unhelpful advice. Having a few simple responses ready can take the pressure off in the moment:",
        ],
        list: [
          "\"We're not really talking about details right now, but thank you for asking.\"",
          "\"This is a private part of our life at the moment — we'll share more when we're ready.\"",
          "\"We appreciate you thinking of us. For now, we'd love support without questions.\"",
        ],
      },
      {
        heading: "Protecting Your Energy",
        paragraphs: [
          "It's okay to step back from conversations, events, or even relationships that feel too heavy right now. Protecting your peace during this time isn't selfish — it's necessary.",
        ],
      },
    ],
  },
  {
    id: "clinic-questions",
    title: "Questions to Ask Your Clinic",
    subtitle: "A helpful list to bring to your next appointment.",
    image: "https://images.pexels.com/photos/8442534/pexels-photo-8442534.jpeg",
    sections: [
      {
        heading: "About Your Protocol",
        list: [
          "What protocol are you recommending for me, and why this one?",
          "How will my medication doses be decided, and will they be adjusted during the cycle?",
          "How many scans and blood tests should I expect, and when?",
        ],
      },
      {
        heading: "About Success & Outcomes",
        list: [
          "What are the clinic's success rates for someone with my age and diagnosis?",
          "How many eggs/embryos would you typically expect for someone in my situation?",
          "What happens if the cycle needs to be cancelled or adjusted partway through?",
        ],
      },
      {
        heading: "About Embryos",
        list: [
          "Will you recommend IVF, ICSI, or both?",
          "Do you offer embryo grading, and what do the grades mean?",
          "Is genetic testing (PGT-A/PGT-M) recommended or available, and what does it involve?",
          "What are the storage options and costs for any remaining embryos?",
        ],
      },
      {
        heading: "About Costs & Logistics",
        list: [
          "What's included in the quoted price, and what might cost extra?",
          "Are there package or multi-cycle options?",
          "Who do I contact with questions between appointments?",
        ],
      },
      {
        heading: "A Gentle Reminder",
        paragraphs: [
          "There's no such thing as a silly question. Writing them down beforehand means you won't forget them in the moment — and it's okay to ask your clinic to slow down or explain something again.",
        ],
      },
    ],
  },
];
export function getReadingMinutes(article: Article): number {
  const text = [
    article.subtitle,
    ...article.sections.flatMap((s) => [s.heading ?? "", ...(s.paragraphs ?? []), ...(s.list ?? [])]),
  ].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
