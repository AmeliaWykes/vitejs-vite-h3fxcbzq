import injectionTipsArt from "../assets/illustrations/injection-tips.svg";
import twoWeekWaitArt from "../assets/illustrations/two-week-wait.svg";
import familyFriendsArt from "../assets/illustrations/family-friends.svg";
import clinicQuestionsArt from "../assets/illustrations/clinic-questions.svg";

export interface ArticleSection {
  heading?: string;
  paragraphs?: string[];
  list?: string[];
  /** Show as a tap-to-open row with this one-line summary, to keep long articles light. */
  summary?: string;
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
    subtitle: "Everything you need to feel calmer and more confident with injections.",
    image: injectionTipsArt,
    sections: [
      {
        heading: "Today's Injection",
        paragraphs: [
          "Tick off each step as you go. It resets every day. This is the general process for a pen injection, so always follow your medicine leaflet and your clinic's instructions.",
        ],
        list: [
          "If it's kept in the fridge, take it out 20 to 30 minutes early (if your clinic allows it)",
          "Lay out your medication, a new needle, a wipe or cotton wool, and your sharps bin",
          "Wash your hands and check the medication name, dose and expiry date",
          "Attach a new needle, and prime the pen if your clinic showed you how",
          "Dial or draw up your exact dose, and double-check it",
          "Clean the skin if advised, and let it dry",
          "Pinch the skin and insert the needle in one quick, smooth movement",
          "Inject slowly, then hold for about 10 seconds",
          "Pull the needle straight out and press gently. Don't rub",
          "Remove the needle as your pen's instructions show, and put it in the sharps bin",
        ],
      },
      {
        heading: "Where to Inject",
        paragraphs: [
          "Usually the tummy, at least 5cm (two finger-widths) from your belly button, or your thighs if your clinic advises. Swap sides each time so one spot doesn't get sore. Log today's spot below to keep track.",
        ],
      },
      {
        heading: "Know Your Injections",
        summary: "Under the skin or into a muscle, and what each type is for.",
        paragraphs: [
          "Most IVF injections go just under the skin (subcutaneous) with a short, thin needle. Some people also have injections into a muscle (intramuscular), which use a longer needle. Your clinic will tell you which you need, and show you how.",
        ],
        list: [
          "Stimulation: helps several eggs grow. Often a pre-filled pen, or powder you mix with liquid.",
          "Blocker: stops you releasing eggs too early. Usually started a few days into stimulation.",
          "Trigger: finishes maturing the eggs. One injection at an exact time.",
          "Progesterone: supports the womb lining after transfer. Often a pessary or gel, sometimes an injection.",
        ],
      },
      {
        heading: "Making It Hurt Less",
        summary: "Ice, relaxing, a quick needle and a slow breath out.",
        list: [
          "Hold a wrapped ice pack on the spot for a minute beforehand to numb it.",
          "Let any alcohol on your skin dry fully first, as wet alcohol stings.",
          "Sit down and relax the area. A quick, confident needle hurts less than a slow one.",
          "Breathe out slowly as you inject.",
          "Avoid bruised or tender spots, scars and stretch marks.",
          "If you're nervous, ask someone to help, or watch the videos below first.",
        ],
      },
      {
        heading: "Timing & Missed Doses",
        summary: "Same time each day, and call your clinic if you miss one.",
        list: [
          "Inject at around the same time each day, and set a phone alarm.",
          "Your trigger must be at the exact time your clinic gives you. Set two alarms and double-check the dose with someone.",
          "If you miss a dose, inject the wrong amount, or aren't sure, call your clinic straight away. Don't take an extra dose to make up for it.",
          "Tick off each dose on the Medication page so you never have to wonder.",
        ],
      },
      {
        heading: "Storing & Travelling",
        summary: "Fridge or room temperature, cool bags and flying.",
        list: [
          "Check each leaflet. Some medication lives in the fridge (2 to 8°C), some at room temperature.",
          "Never freeze it, and keep it out of heat and direct sunlight.",
          "For days out, use a cool bag with an ice pack, without the medication touching the ice pack.",
          "If you're flying, keep medication in your hand luggage and ask your clinic for a letter about carrying needles.",
        ],
      },
      {
        heading: "Afterwards & Sharps",
        summary: "What's normal, and how to get rid of needles safely.",
        list: [
          "A little redness, a small bruise or some stinging is normal, and usually fades within a day or two.",
          "A cool compress can ease soreness.",
          "When your sharps bin is about three-quarters full, close it and return it to your clinic or pharmacy, or ask your council about a collection.",
          "Never put needles in household rubbish.",
        ],
      },
      {
        heading: "For Partners",
        summary: "Simple ways to help with injections.",
        list: [
          "Ask how you can help. Some people want their partner to inject, others just want company.",
          "Learn the steps together at the clinic, or with the videos below.",
          "Take care of the practical bits: alarms, laying out supplies, emptying the sharps bin.",
          "Make it a small ritual: a favourite song, a hug, or a cup of tea afterwards.",
        ],
      },
      {
        heading: "When to Get Help",
        list: [
          "Call your clinic if a spot becomes very red, hot, swollen or painful, or you have a high temperature.",
          "Call your clinic urgently if you have severe tummy pain or bloating, feel very sick, or are weeing much less than usual.",
          "Call 999 if you have difficulty breathing, swelling of your face or lips, or feel faint.",
        ],
      },
      {
        heading: "Be Kind to Yourself",
        paragraphs: [
          "However you get through this part of your journey, whether teary, matter-of-fact, needing help or doing it on your own, it's okay. You're doing something hard, every single day, and that deserves recognition.",
        ],
      },
    ],
  },
  {
    id: "two-week-wait",
    title: "Coping with the Two-Week Wait",
    subtitle: "Gentle ways to move through one of the hardest parts of the process.",
    image: twoWeekWaitArt,
    sections: [
      {
        heading: "Why It Feels So Hard",
        paragraphs: [
          "The two-week wait can feel like holding your breath for fourteen days straight. There's no test, no scan, no answer: just time, and the thoughts that fill it. It's completely normal for this to feel harder than the physical parts of treatment.",
          "After weeks of appointments and injections, the busyness suddenly stops. You've done everything you can, and now there's nothing to do but wait. That loss of control is often what makes it so hard.",
        ],
      },
      {
        heading: "Things That Might Help",
        list: [
          "Keep gently busy. Light distractions like a favourite show, a book or a slow walk won't change the outcome, but they can soften the waiting.",
          "Limit symptom-spotting where you can. Early symptoms (or the lack of them) don't reliably predict the result, even though it's hard not to analyse every twinge.",
          "Hold off on home testing before your clinic's date, if you can. Testing too early can give a false negative, and some trigger injections can cause a false positive.",
          "Let yourself rest. Low mood, tiredness and irritability are common. Treat yourself the way you'd treat a friend going through it.",
          "Go easy on online forums. They can be comforting, but reading other people's symptoms often adds to the worry.",
          "Plan one small nice thing for each day, like a favourite meal, a call with a friend or an early night.",
        ],
      },
      {
        heading: "What's Happening in Your Body",
        summary: "Why symptoms can't tell you either way, and when to call your clinic.",
        paragraphs: [
          "If the embryo implants, it usually does so within a few days of transfer. It then starts making hCG, the pregnancy hormone. hCG takes time to build up to a level a test can pick up, which is why your clinic gives you a specific test date.",
        ],
        list: [
          "Keep taking your medication (usually progesterone) exactly as prescribed until your clinic tells you to stop, even if you have some bleeding.",
          "Progesterone itself can cause sore breasts, bloating, tiredness and mood changes. So these can't tell you whether it has worked.",
          "Light spotting or cramping is common and doesn't mean it hasn't worked. Some people have no symptoms at all and get a positive result.",
          "Call your clinic if you have heavy bleeding, severe pain, a high temperature, or severe bloating or breathlessness.",
        ],
      },
      {
        heading: "Day-to-Day Life",
        summary: "Work, exercise, caffeine and rest.",
        paragraphs: [
          "For most people, normal daily life is fine during the wait. Bed rest isn't needed and doesn't improve the chances of success. Your clinic may give you its own advice, so follow that first.",
        ],
        list: [
          "Gentle exercise like walking is usually fine. Check with your clinic before anything strenuous.",
          "Carry on eating well and taking your folic acid.",
          "Keep caffeine under 200mg a day (about two mugs of instant coffee) and avoid alcohol, as you would in early pregnancy.",
          "Going to work can be a helpful distraction, but it's also okay to take time off if you need it.",
        ],
      },
      {
        heading: "Planning for Test Day",
        summary: "When to test, who to have with you, and what happens next.",
        list: [
          "Decide in advance when and where you'll test, and who you'd like with you.",
          "Test on the day your clinic gives you, first thing in the morning, using the type of test they recommend.",
          "Keep the rest of the day free if you can, whatever the result.",
          "Think about who you'll tell, and how. Some people like to tell one trusted person to share the news with others.",
          "If the result is positive, the clinic will usually arrange an early scan a few weeks later. If it's negative, keep taking your medication until the clinic says to stop, and ask about a follow-up appointment.",
        ],
      },
      {
        heading: "It's Okay to Feel Both",
        paragraphs: [
          "Hope and fear can sit side by side during this wait, and you don't need to choose one. Whatever you're feeling on any given day, it doesn't mean you're doing this wrong.",
          "If you have support, such as a partner, friend, counsellor or online community, lean on it. Every licensed UK fertility clinic must offer you access to counselling, so it's always okay to ask. You don't have to carry these two weeks alone.",
        ],
      }
    ],
  },
  {
    id: "family-friends",
    title: "Talking to Family & Friends",
    subtitle: "How to share (or not share) your journey, on your terms.",
    image: familyFriendsArt,
    sections: [
      {
        heading: "There's No Right Way to Share",
        paragraphs: [
          "Some people find comfort in telling loved ones everything, step by step. Others prefer to keep it private, share only a little, or tell nobody at all. All of these are completely valid. This is your story to tell however feels right for you.",
          "You can also change your mind. Many people share more, or less, as treatment goes on.",
        ],
      },
      {
        heading: "Handling Questions (and Comments)",
        paragraphs: [
          "Well-meaning friends and family sometimes ask invasive questions or offer unhelpful advice. Having a few simple responses ready can take the pressure off in the moment:",
        ],
        list: [
          "“We're not really talking about details right now, but thank you for asking.”",
          "“This is a private part of our life at the moment. We'll share more when we're ready.”",
          "“We appreciate you thinking of us. For now, we'd love support without questions.”",
          "“Thanks. Our clinic is looking after all of that.” (for unasked-for advice)",
          "“I'd rather not talk about it today, but can we do something fun instead?”",
        ],
      },
      {
        heading: "What Helps (to Share With Them)",
        paragraphs: [
          "People who love you often want to help but don't know how. It's okay to tell them. You could share this list:",
        ],
        list: [
          "Ask “How are you doing today?” rather than “Any news?”",
          "Let us bring it up. We'll share news when we're ready.",
          "Please avoid “Just relax and it'll happen” or stories about someone else's success.",
          "Practical help means a lot: a meal, a lift to an appointment, or a walk together.",
          "It's okay not to know what to say. “I'm here for you” is enough.",
        ],
      },
      {
        heading: "Deciding Who to Tell",
        summary: "Finding the people who leave you feeling better.",
        list: [
          "Think about who makes you feel better after you've spoken to them, and who leaves you drained. That's often a good guide.",
          "It can help to have at least one person outside your relationship you can be honest with.",
          "Telling a few people means you'll have support on hard days, but it also means more people asking for updates.",
          "Agree a shared approach with your partner, so neither of you is caught off guard by the other's answers.",
        ],
      },
      {
        heading: "Deciding What to Share",
        summary: "Keeping dates private, and sharing on your terms.",
        list: [
          "You might share that you're having treatment, but keep the dates private, so nobody is waiting on test day.",
          "Some people only share news once there's something to share, good or bad.",
          "You don't owe anyone details about diagnoses, results or why you're having IVF, even people who are close to you or mean well.",
          "If it's easier, you can tell one trusted person and ask them to pass on updates.",
        ],
      },
      {
        heading: "Pregnancy News and Baby Events",
        summary: "It's okay to feel happy for them and sad for you.",
        list: [
          "It's normal to feel happy for someone and sad for yourself at the same time.",
          "It's okay to ask friends to tell you their pregnancy news by message, so you can react in your own time.",
          "You can skip baby showers or send a gift instead. Real friends will understand.",
          "Plan something kind for yourself after events you know will be hard.",
        ],
      },
      {
        heading: "Telling Work",
        summary: "What you need to tell them, and your rights in the UK.",
        paragraphs: [
          "You don't have to tell your employer you're having IVF. If you choose to, you may only need to tell your manager or HR. In the UK there's no automatic right to time off for IVF appointments, but many employers have a fertility policy, so it's worth checking. Once an embryo has been transferred, you're protected against pregnancy discrimination from the transfer date.",
        ],
      },
      {
        heading: "Protecting Your Energy",
        paragraphs: [
          "It's okay to step back from conversations, events, or even relationships that feel too heavy right now. Protecting your peace during this time isn't selfish. It's necessary.",
        ],
      }
    ],
  },
  {
    id: "clinic-questions",
    title: "Questions to Ask Your Clinic",
    subtitle: "Tick them off as you go, and add your own.",
    image: clinicQuestionsArt,
    sections: [
      {
        heading: "Before You Start",
        paragraphs: [
          "Tap a question to tick it off once it's been answered. Your ticks and your own questions are saved on your phone.",
        ],
      },
      {
        heading: "About Your Diagnosis & Tests",
        list: [
          "What do my test results mean for my treatment?",
          "Are there any other tests you'd recommend before we start, for either of us?",
          "Is there anything we can do before treatment to improve our chances?",
        ],
      },
      {
        heading: "About Your Protocol",
        list: [
          "What protocol are you recommending for me, and why this one?",
          "How will my medication doses be decided, and will they be adjusted during the cycle?",
          "How many scans and blood tests should I expect, and when?",
          "What side effects should I look out for, and when should I call you?",
        ],
      },
      {
        heading: "About Success & Outcomes",
        list: [
          "What are the clinic's success rates for someone of my age and situation? (You can compare clinics on the HFEA website.)",
          "How many eggs or embryos would you typically expect for someone like me?",
          "What happens if the cycle needs to be cancelled or changed partway through?",
        ],
      },
      {
        heading: "About Egg Collection",
        list: [
          "What kind of sedation or anaesthetic will I have?",
          "How long will I need to be at the clinic, and how much time off should I plan?",
          "What pain relief can I take afterwards?",
        ],
      },
      {
        heading: "About Embryos",
        list: [
          "Will you recommend IVF, ICSI, or both?",
          "How and when will you update us on how the embryos are developing?",
          "Do you grade embryos, and what do the grades mean?",
          "Is genetic testing (PGT-A) recommended for us, and what are the pros and cons?",
          "How many embryos do you recommend transferring, and why?",
          "What are the storage options and costs for any remaining embryos?",
        ],
      },
      {
        heading: "About Transfer & After",
        list: [
          "Will it be a fresh or frozen transfer, and why?",
          "Which medication will I need after transfer, and for how long?",
          "When exactly should I test, and what kind of test should I use?",
          "What happens next if the result is positive, and if it's negative?",
        ],
      },
      {
        heading: "About Costs & Logistics",
        list: [
          "What's included in the quoted price, and what might cost extra (for example medication, freezing or storage)?",
          "Am I eligible for NHS funding, and how many cycles would that cover?",
          "Are there package or multi-cycle options?",
          "Who do I contact with questions between appointments, and out of hours?",
          "How do I access the counselling you offer?",
        ],
      },
      {
        heading: "A Gentle Reminder",
        paragraphs: [
          "There's no such thing as a silly question. Writing them down beforehand means you won't forget them in the moment, and it's okay to ask your clinic to slow down or explain something again.",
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
