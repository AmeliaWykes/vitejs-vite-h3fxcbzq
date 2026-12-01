import injectionTipsArt from "../assets/illustrations/injection-tips.svg";
import twoWeekWaitArt from "../assets/illustrations/two-week-wait.svg";
import familyFriendsArt from "../assets/illustrations/family-friends.svg";
import clinicQuestionsArt from "../assets/illustrations/clinic-questions.svg";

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
    subtitle: "Everything you need to feel calmer and more confident with injections.",
    image: injectionTipsArt,
    sections: [
      {
        heading: "Know Your Injections",
        paragraphs: [
          "Most IVF injections go just under the skin (called subcutaneous), usually in the tummy, with a short, thin needle. Some people also have injections into a muscle (intramuscular), which use a longer needle. Your clinic will tell you which you need, and show you how.",
        ],
        list: [
          "Stimulation injections help several eggs grow. They often come as a pre-filled pen, or as powder you mix with liquid.",
          "Blocker injections stop you releasing eggs too early. They're usually started a few days into stimulation.",
          "The trigger injection finishes maturing the eggs. It's a single injection at an exact time.",
          "Progesterone supports the womb lining after transfer. It's often a pessary or gel, but sometimes an injection.",
        ],
      },
      {
        heading: "Before You Begin",
        paragraphs: [
          "If your medication is kept in the fridge, take it out about 20 to 30 minutes before, if your clinic allows it. Cold medication can sting more, and letting it warm up often makes things a little gentler.",
          "Set yourself up somewhere calm: a clean, well-lit spot with everything laid out, including your medication, a fresh needle, an alcohol wipe or cotton wool, and your sharps bin within reach.",
        ],
      },
      {
        heading: "Step by Step",
        paragraphs: [
          "This is the general process for a pen injection under the skin. Always follow the leaflet and your clinic's instructions, as each medication is a little different.",
        ],
        list: [
          "Wash your hands well and check the medication name, dose and expiry date.",
          "Attach a new needle and remove its caps. If your pen needs priming (an “air shot”), do it the way your clinic showed you.",
          "Dial or draw up your exact dose, and double-check it.",
          "Choose your spot: usually the tummy, at least 5cm (two finger-widths) away from your belly button.",
          "Clean the skin if your clinic advises it, and let it dry.",
          "Gently pinch a fold of skin and insert the needle in one quick, smooth movement, at the angle you were shown.",
          "Press the plunger slowly and steadily. With a pen, keep the needle in for about 10 seconds after the dose counter reaches zero.",
          "Pull the needle straight out, let go of the skin, and press gently with cotton wool. Don't rub.",
          "Remove the needle the way your pen's instructions show, and put it straight into your sharps bin.",
        ],
      },
      {
        heading: "During the Injection",
        list: [
          "Rotate injection sites (left and right sides of your tummy, or thighs if advised) to avoid soreness building up in one spot.",
          "A quick, confident movement as the needle goes in usually hurts less than a slow one.",
          "Breathe out slowly as you inject. It can help your body relax.",
          "If you're nervous about needles, ask a partner, friend or family member to help, or watch your clinic's demonstration video beforehand.",
        ],
      },
      {
        heading: "Making It Hurt Less",
        list: [
          "Hold an ice pack (wrapped in a cloth) on the spot for a minute beforehand to numb it.",
          "Let any alcohol on your skin dry fully before injecting, as wet alcohol stings.",
          "Relax the area. Sitting down, with your shoulders loose, makes a real difference.",
          "Avoid bruised or tender spots, scars and stretch marks.",
          "Some mixed medications sting more than others. If one stings, injecting slowly can help.",
        ],
      },
      {
        heading: "Timing & Missed Doses",
        list: [
          "Try to inject at around the same time each day, and set a phone alarm.",
          "Your trigger injection must be at the exact time your clinic gives you. Set two alarms, and double-check the dose with someone.",
          "If you miss a dose, inject the wrong amount, or aren't sure, call your clinic straight away. Don't take an extra dose to make up for it.",
          "Write down the time and dose each day, or tick them off on the Medication page, so you never have to wonder.",
        ],
      },
      {
        heading: "Storing & Travelling With Medication",
        list: [
          "Check the leaflet for each medication. Some must be kept in the fridge (between 2 and 8°C) and some are fine at room temperature.",
          "Never freeze medication, and keep it away from direct heat and sunlight.",
          "For days out or short trips, use a cool bag with an ice pack, without letting the medication touch the ice pack directly.",
          "If you're flying, keep medication in your hand luggage and ask your clinic for a letter explaining why you're carrying needles.",
        ],
      },
      {
        heading: "Afterwards",
        paragraphs: [
          "A little redness, a small bruise or some stinging is normal, and usually fades within a day or two. A cool compress can ease soreness.",
          "Your clinic or pharmacy will give you a sharps bin. When it's about three-quarters full, close it and return it to where you got it, or ask your local council about a collection. Never put needles in household rubbish.",
        ],
      },
      {
        heading: "When to Get Help",
        list: [
          "Call your clinic if an injection spot becomes very red, hot, swollen or painful, or you have a high temperature. These can be signs of infection.",
          "Call your clinic urgently if you have severe tummy pain or bloating, feel very sick, or notice you're weeing much less than usual.",
          "Call 999 if you have difficulty breathing, swelling of your face or lips, or feel faint, as these can be signs of a serious allergic reaction.",
        ],
      },
      {
        heading: "For Partners",
        list: [
          "Ask how you can help. Some people want their partner to do the injection, others just want company.",
          "Learn the steps together at the clinic's teaching session, or by watching the videos below.",
          "Take care of the practical bits: alarms, laying out supplies, and emptying the sharps bin.",
          "Make injection time a small ritual, like a favourite song, a hug or a cup of tea afterwards.",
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
        heading: "What's Happening in Your Body",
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
        heading: "Day-to-Day Life",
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
      },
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
        heading: "Deciding Who to Tell",
        list: [
          "Think about who makes you feel better after you've spoken to them, and who leaves you drained. That's often a good guide.",
          "It can help to have at least one person outside your relationship you can be honest with.",
          "Telling a few people means you'll have support on hard days, but it also means more people asking for updates.",
          "Agree a shared approach with your partner, so neither of you is caught off guard by the other's answers.",
        ],
      },
      {
        heading: "Deciding What to Share",
        list: [
          "You might share that you're having treatment, but keep the dates private, so nobody is waiting on test day.",
          "Some people only share news once there's something to share, good or bad.",
          "You don't owe anyone details about diagnoses, results or why you're having IVF, even people who are close to you or mean well.",
          "If it's easier, you can tell one trusted person and ask them to pass on updates.",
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
        heading: "Pregnancy News and Baby Events",
        list: [
          "It's normal to feel happy for someone and sad for yourself at the same time.",
          "It's okay to ask friends to tell you their pregnancy news by message, so you can react in your own time.",
          "You can skip baby showers or send a gift instead. Real friends will understand.",
          "Plan something kind for yourself after events you know will be hard.",
        ],
      },
      {
        heading: "Telling Work",
        paragraphs: [
          "You don't have to tell your employer you're having IVF. If you choose to, you may only need to tell your manager or HR. In the UK there's no automatic right to time off for IVF appointments, but many employers have a fertility policy, so it's worth checking. Once an embryo has been transferred, you're protected against pregnancy discrimination from the transfer date.",
        ],
      },
      {
        heading: "Protecting Your Energy",
        paragraphs: [
          "It's okay to step back from conversations, events, or even relationships that feel too heavy right now. Protecting your peace during this time isn't selfish. It's necessary.",
        ],
      },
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
