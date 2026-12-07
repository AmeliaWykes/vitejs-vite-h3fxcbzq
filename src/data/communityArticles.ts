import injectionTipsArt from "../assets/illustrations/injection-tips.svg";
import twoWeekWaitArt from "../assets/illustrations/two-week-wait.svg";
import familyFriendsArt from "../assets/illustrations/family-friends.svg";
import clinicQuestionsArt from "../assets/illustrations/clinic-questions.svg";
import talkingTogetherArt from "../assets/illustrations/talking-together.svg";
import iuiGuideArt from "../assets/illustrations/iui-guide.svg";
import { moreArticles } from "./moreArticles";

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
          "Tick each step as you go. It resets every day. Pens differ, so always follow your own medicine leaflet and clinic.",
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
        list: [
          "Usually your tummy, at least 5cm (two finger-widths) from your belly button.",
          "Or the front of your thigh, if your clinic says so.",
          "Swap sides each time so one spot doesn't get sore. You can keep track of spots on the Medication page.",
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
        heading: "For Whoever Is Helping",
        summary: "Simple ways a partner, friend or family member can help.",
        list: [
          "Ask how you can help. Some people want someone else to inject, others just want company.",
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
        heading: "Messages You Can Send",
        paragraphs: [
          "Sometimes the hardest part is finding the words. Pick a topic, then copy a message or send it straight from here. Change anything you like, and fill in the bits in [brackets].",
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
    id: "talking-together",
    title: "Talking to Each Other",
    subtitle: "Ways to say what you need, and really hear each other, through treatment.",
    image: talkingTogetherArt,
    sections: [
      {
        heading: "Why It Can Feel Hard",
        paragraphs: [
          "Fertility treatment puts a lot of pressure on a couple. One of you goes through the injections, scans and procedures, while the other can feel helpless or shut out. You might cope in very different ways: one wants to talk about it all, the other wants a break from it. Neither way is wrong.",
          "Feeling distant, irritable or misunderstood at times is really common. It doesn't mean something is wrong with your relationship. It usually means you're both under strain and need a bit of help talking about it.",
        ],
      },
      {
        heading: "Try This: A Weekly Check-In",
        paragraphs: [
          "Pick a regular time, like Sunday evening, for about 20 minutes. Put your phones away. Take turns answering these, while the other person just listens:",
        ],
        list: [
          "“This week I've felt…”",
          "“Something that helped me was…”",
          "“Something that was hard was…”",
          "“One thing I'd love from you this week is…”",
          "“Something I appreciated about you was…”",
        ],
      },
      {
        heading: "Try This: Conversation Cards",
        paragraphs: [
          "A gentle way to talk about more than treatment. Pick a deck, then take turns drawing a card and answering. Start with Light and fun if you're both tired.",
        ],
      },
      {
        heading: "Try This: Listen, Then Repeat Back",
        summary: "A simple way to feel really heard.",
        paragraphs: [
          "When something feels big, try this. One person talks for 3 to 5 minutes. The other doesn't answer, fix or explain. They just listen, then say back what they heard, starting with “What I'm hearing is…”. Then ask, “Did I get that right?” and “Is there more?”. When the speaker feels heard, swap over.",
          "It feels a bit awkward at first, but it stops conversations turning into arguments, and helps you both feel understood.",
        ],
      },
      {
        heading: "Saying What You Need",
        summary: "Sentence starters for the hard bits.",
        paragraphs: [
          "It's easier for your partner to help when you tell them exactly what would help. These can make it easier to start:",
        ],
        list: [
          "“I feel ___ when ___. It would really help if ___.”",
          "“I don't need you to fix this. I just need you to listen.”",
          "“Can we talk about something that's on my mind? It doesn't have to be now.”",
          "“I'm finding today hard. Could we have a quiet night in?”",
          "“I'm scared about ___. Are you worried about it too?”",
          "“I know you're trying to help. What I need right now is ___.”",
        ],
      },
      {
        heading: "If You're the Partner Not Having Treatment",
        summary: "Ideas for feeling useful, and looking after yourself too.",
        list: [
          "Learn the plan: know the medication times, appointment dates and test day. Ask to help with injections if they'd like that.",
          "Go to appointments when you can, especially scans, egg collection and transfer.",
          "Ask “How are you feeling?” rather than “Any symptoms?”.",
          "Your feelings matter too. It's okay to say you're worried, sad or exhausted.",
          "Find someone of your own to talk to, like a friend, a support group or a counsellor.",
        ],
      },
      {
        heading: "Try This: IVF-Free Time",
        summary: "Protecting your relationship from treatment taking over.",
        paragraphs: [
          "Treatment can take over every conversation. Try agreeing on IVF-free time, like a walk, a meal or a film night where you don't talk about treatment at all. Some couples also agree on a set “worry time” of 15 to 20 minutes a day for treatment talk, so it doesn't spill into everything.",
        ],
      },
      {
        heading: "Making Big Decisions Together",
        summary: "Money, how many rounds, who to tell, and what if it doesn't work.",
        paragraphs: [
          "Big decisions can be easier if you each think them through on your own first. Write down your answers separately, then compare and talk through where you differ:",
        ],
        list: [
          "How much are we comfortable spending, and on what?",
          "How many rounds feel right for us to try?",
          "Who do we want to tell, and how much?",
          "What would we do with any frozen embryos?",
          "If treatment doesn't work, what might we want to think about next?",
        ],
      },
      {
        heading: "Closeness and Sex",
        summary: "Keeping intimacy that isn't about treatment.",
        paragraphs: [
          "Treatment can make sex feel like a task, or something to avoid. Keep some closeness that has nothing to do with trying for a baby: cuddles on the sofa, holding hands, a bath together. Follow your clinic's advice about sex during treatment, and talk honestly about what feels okay for each of you.",
        ],
      },
      {
        heading: "When to Get Extra Support",
        summary: "Counselling and support lines in the UK.",
        paragraphs: [
          "If you keep having the same argument, feel very low, or feel like you can't reach each other, talking to someone can really help. UK fertility clinics must offer you access to a counsellor, so ask yours. Fertility Network UK has a free support line and groups, and Relate offers couples counselling. If you ever feel unable to cope, speak to your GP, or call Samaritans on 116 123, any time.",
        ],
      }
    ],
  },
  {
    id: "iui-guide",
    title: "IUI Explained",
    subtitle: "What intrauterine insemination is, and what to expect, step by step.",
    image: iuiGuideArt,
    sections: [
      {
        heading: "What Is IUI?",
        paragraphs: [
          "IUI stands for intrauterine insemination. Sperm is washed and concentrated in the lab, then placed straight into the womb through a thin, soft tube, around the time an egg is released. Fertilisation then happens inside the body, just as it would naturally.",
          "It's simpler and less intensive than IVF: there's no egg collection and no anaesthetic, and the procedure itself only takes a few minutes.",
          "If you're having IUI, choose IUI in About me. The app will show IUI stages and hide the egg and embryo parts.",
        ],
      },
      {
        heading: "Who It's Used For",
        summary: "Including same-sex couples and people using donor sperm.",
        list: [
          "Same-sex female couples and single people using donor sperm",
          "People who can't have, or find it very difficult to have, vaginal sex",
          "When sperm needs to be washed first, for example because of a health condition",
          "Some clinics also offer it for mild sperm problems or unexplained infertility",
        ],
        paragraphs: [
          "NHS funding for IUI varies by area, and some areas ask same-sex couples to try a number of self-funded cycles first. Your GP or clinic can tell you the rules where you live.",
        ],
      },
      {
        heading: "Before You Start",
        summary: "Tests to check everything's ready.",
        list: [
          "A scan to check your tubes are open (often called HyCoSy or HSG), as the sperm needs to reach the egg",
          "A semen analysis, or choosing donor sperm with your clinic",
          "Screening blood tests, and signing consent forms",
          "A plan for whether the cycle will be natural or use fertility medicine",
        ],
      },
      {
        heading: "The Steps",
        paragraphs: [
          "Every clinic does things a little differently, but a typical IUI cycle looks like this:",
        ],
        list: [
          "Day 1 of your period: you call the clinic to start the cycle",
          "Medicine, if you're having it: tablets like letrozole or clomifene, or low-dose injections, to help 1 or 2 eggs grow",
          "Monitoring: scans (and sometimes blood or ovulation tests) to track the follicles growing",
          "Trigger: once a follicle is ready, you may have a trigger injection to time the release of the egg",
          "IUI day: usually around a day and a half after the trigger, or when an ovulation test turns positive",
          "The two-week wait, then a pregnancy test on the date your clinic gives you",
        ],
      },
      {
        heading: "On the Day",
        summary: "What the insemination itself is like.",
        paragraphs: [
          "If you're using your partner's sperm, they'll give a sample at the clinic (or bring one from home) that morning. Your clinic will tell you how many days to avoid ejaculating beforehand. Donor sperm is thawed by the lab.",
          "The insemination feels a lot like a smear test. A speculum is used, and a thin tube passes through the cervix to place the sperm in the womb. It takes a few minutes, and most people only feel mild cramping. You can usually go about your normal day afterwards.",
        ],
      },
      {
        heading: "Afterwards",
        summary: "What's normal, and the two-week wait.",
        list: [
          "Mild cramping or light spotting for a day or two is common",
          "You don't need bed rest: normal, gentle activity is fine",
          "Take any medication, like progesterone, exactly as prescribed",
          "Test on the day your clinic gives you, usually about two weeks later. Testing early can be misleading, especially after a trigger injection",
          "Call your clinic if you have a fever, severe pain or heavy bleeding",
        ],
      },
      {
        heading: "Your Chances",
        summary: "Why several cycles are often needed.",
        paragraphs: [
          "The chance of pregnancy in each IUI cycle is lower than with IVF, and depends a lot on age and the reason for treatment. Because of this, clinics often plan several cycles. Ask your clinic for its own success rates. The HFEA (the UK fertility regulator) website also lets you compare clinics.",
          "If fertility medicine makes too many eggs grow, the clinic may cancel the cycle to avoid the risk of twins or triplets. That can be disappointing, but it's done to keep you safe.",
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
  ...moreArticles,
];
export function getReadingMinutes(article: Article): number {
  const text = [
    article.subtitle,
    ...article.sections.flatMap((s) => [s.heading ?? "", ...(s.paragraphs ?? []), ...(s.list ?? [])]),
  ].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
