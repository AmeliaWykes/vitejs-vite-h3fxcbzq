import type { ArticleSection } from "./communityArticles";
import eggCollectionArt from "../assets/illustrations/egg-collection.svg";
import frozenTransferArt from "../assets/illustrations/frozen-transfer.svg";
import mentalHealthArt from "../assets/illustrations/mental-health.svg";
import supportersArt from "../assets/illustrations/supporters.svg";
import intimacyArt from "../assets/illustrations/intimacy.svg";
import everydayArt from "../assets/illustrations/everyday-life.svg";
import hardDaysArt from "../assets/illustrations/hard-days.svg";
import pregnancyArt from "../assets/illustrations/pregnancy-after-ivf.svg";

/** Newer Community articles. Same shape as the others; joined onto the main list in communityArticles.ts. */
export const moreArticles: { id: string; title: string; subtitle: string; image: string; sections: ArticleSection[] }[] = [
  {
    id: "egg-collection-day",
    title: "Egg Collection Day",
    subtitle: "What to expect on the day, and how to look after yourself afterwards.",
    image: eggCollectionArt,
    sections: [
      {
        heading: "Before You Go",
        list: [
          "Follow your clinic's instructions about eating and drinking. Most ask you not to eat for about 6 hours beforehand.",
          "Take your trigger injection at exactly the time you were given. Collection is timed around it.",
          "Skip make-up, perfume, nail varnish and jewellery. Scents can affect the lab, and the team may need to see your nails.",
          "Wear loose, comfy clothes, and bring a dressing gown, socks and a sanitary pad.",
          "If fresh sperm is being used, the sample is usually given on the same morning. Check how many days without ejaculating the clinic recommends.",
          "Arrange for someone to take you home and stay with you. You can't drive for 24 hours after sedation.",
        ],
      },
      {
        heading: "On the Day",
        paragraphs: [
          "Most UK clinics use sedation rather than a general anaesthetic, so you'll be very drowsy and comfortable, and probably won't remember much.",
          "A thin needle is passed through the vaginal wall, guided by an ultrasound scan, to drain fluid from each follicle. It usually takes 15 to 30 minutes. The embryologist checks the fluid for eggs straight away.",
          "You'll rest on the ward for an hour or two, and someone will usually tell you how many eggs were collected before you go home.",
        ],
      },
      {
        heading: "Afterwards",
        summary: "Rest, pain relief, and the call about fertilisation.",
        list: [
          "Cramping, bloating and a little spotting are common for a day or two. Paracetamol usually helps. Check with your clinic before taking ibuprofen.",
          "Rest for the rest of the day. Many people feel back to normal within a day or two.",
          "Start any medicine you've been given, such as progesterone, exactly as your clinic says.",
          "The embryology team will usually ring the next day to tell you how many eggs have fertilised.",
          "It's normal not every follicle has an egg, and not every egg is mature. The number collected is only the first part of the story.",
        ],
      },
      {
        heading: "When to Call Your Clinic",
        summary: "Signs of OHSS or other problems.",
        list: [
          "Severe tummy pain or swelling",
          "Feeling or being sick, or not being able to keep fluids down",
          "Passing much less wee than usual",
          "Shortness of breath",
          "Heavy bleeding, or a high temperature",
          "If you can't reach your clinic, call 111, or 999 in an emergency.",
        ],
      },
    ],
  },
  {
    id: "frozen-transfer",
    title: "Frozen Transfer Explained",
    subtitle: "How a frozen embryo transfer works, from planning to transfer day.",
    image: frozenTransferArt,
    sections: [
      {
        heading: "What It Is",
        paragraphs: [
          "A frozen embryo transfer (FET) uses an embryo frozen in an earlier cycle. Because the eggs have already been collected, there's no stimulation and no egg collection. Many people find it physically gentler.",
          "Embryos are frozen using a very fast method called vitrification. Most good-quality blastocysts survive being thawed.",
        ],
      },
      {
        heading: "Getting Your Lining Ready",
        paragraphs: [
          "The womb lining has to be ready at the right time. Clinics do this with your natural cycle, with medicines, or a mix of both. The IVF guide has the full details of each way under Protocols.",
        ],
        list: [
          "Natural cycle: your own ovulation is tracked, and transfer is timed from it.",
          "Medicated cycle: oestrogen builds the lining, then progesterone is added before transfer.",
          "You'll usually have one or two scans to check the lining.",
        ],
      },
      {
        heading: "Transfer Day",
        summary: "What happens, and how long it takes.",
        list: [
          "The embryo is thawed in the morning. The clinic may ring to say it has survived before you come in.",
          "You'll often be asked to have a comfortably full bladder, which helps the scan.",
          "A thin, soft tube is passed through the cervix, a bit like a smear test. It only takes a few minutes, and you can often watch on the screen.",
          "You can go home soon afterwards and carry on with normal, gentle activity.",
        ],
      },
      {
        heading: "After the Transfer",
        list: [
          "Keep taking every medicine exactly as prescribed until your clinic tells you to stop.",
          "Bed rest isn't needed and doesn't improve the chances of success.",
          "Your clinic will give you a test date, usually around 9 to 11 days after a blastocyst transfer.",
          "The two-week wait article has ideas for getting through it.",
        ],
      },
    ],
  },
  {
    id: "mental-health",
    title: "Looking After Your Mental Health",
    subtitle: "Why IVF can feel so heavy, and gentle ways to look after your mind.",
    image: mentalHealthArt,
    sections: [
      {
        heading: "It's a Lot",
        paragraphs: [
          "Fertility treatment asks a huge amount of you. There are injections, scans, early starts and big decisions, all while waiting for news that matters more than almost anything. On top of that, the hormones themselves can make feelings bigger and harder to manage.",
          "Studies show people going through fertility treatment can feel as anxious and low as people living with other serious health conditions. So if you're finding it hard, it isn't because you're weak or doing it wrong. It's because this is hard.",
          "Partners and supporters can feel it just as much, even if they show it differently or feel they have to stay strong.",
        ],
      },
      {
        heading: "Feelings You Might Have",
        summary: "Grief, guilt, jealousy, anger and more. All of it is normal.",
        list: [
          "Grief, each time a cycle ends, a test is negative or a plan changes. You're allowed to grieve things that haven't happened.",
          "Guilt, wondering whether something you did caused this. It almost certainly didn't.",
          "Jealousy or sadness when others announce pregnancies, even people you love.",
          "Anger at your body, at the unfairness of it, or at people who say the wrong thing.",
          "Anxiety before scans, calls and test day, or a constant hum of worry in the background.",
          "Feeling cut off, like no one around you really understands.",
          "Feeling numb or flat, especially after many rounds. This is a way of protecting yourself.",
        ],
      },
      {
        heading: "How Are You Today?",
        paragraphs: ["Taking a moment to notice how you feel can help. Your check-ins are saved, so you can look back and spot patterns, like harder days around appointments."],
      },
      {
        heading: "When Hormones Play a Part",
        summary: "Why some medicines can affect your mood.",
        list: [
          "Down-regulation can bring menopause-like symptoms: hot flushes, poor sleep, headaches and low mood.",
          "During stimulation, rising hormones can make you more emotional, tearful or irritable.",
          "Progesterone can make some people feel tired, flat or low.",
          "These effects are real and usually pass. Tell your clinic if your mood is worrying you. Don't stop any medicine without speaking to them first.",
        ],
      },
      {
        heading: "Small Things That Help",
        list: [
          "Keep one or two things in your week that have nothing to do with IVF, like a class, a hobby or a regular catch-up.",
          "Get outside every day, even for ten minutes. Daylight and movement both lift mood.",
          "Set a time limit on research and forums, especially late at night.",
          "Choose one or two people you can be completely honest with.",
          "Write things down. A journal, a worry list, or questions for the clinic can get things out of your head.",
          "Say no to things that feel too much right now. Protecting your energy is allowed.",
          "Plan something to look forward to after each big step, like a favourite meal after egg collection.",
        ],
      },
      {
        heading: "Try It Now: A Calming Minute",
        paragraphs: ["When your mind is racing, slowing your breathing is one of the quickest ways to calm your body. Try one of these now."],
      },
      {
        heading: "Kinder Thoughts",
        summary: "Swap harsh thoughts for kinder, truer ones.",
        paragraphs: ["Our minds can be harsh during treatment. When you notice a thought like the ones below, try swapping it for something you'd say to a friend."],
        list: [
          "“This is my fault.” → “Infertility is a medical condition. I didn't cause it.”",
          "“Everyone else finds this easy.” → “Lots of people struggle with this quietly. I'm not alone.”",
          "“If I stress, it won't work.” → “Stress doesn't make IVF fail. My feelings are allowed.”",
          "“I should be coping better.” → “I'm doing something really hard, and I'm still going.”",
          "“It's never going to happen.” → “I don't know what will happen, and today I just need to get through today.”",
        ],
      },
      {
        heading: "Coping Differently as a Couple",
        summary: "Why you might not feel the same way at the same time.",
        list: [
          "One of you might want to talk it through while the other wants to keep busy. Neither way is wrong.",
          "Try a short, regular check-in, like ten minutes on a Sunday evening, so feelings don't build up.",
          "Ask “What do you need from me this week?” rather than guessing.",
          "The Talking to Each Other article has conversation cards you can use together.",
        ],
      },
      {
        heading: "When to Get More Help",
        summary: "Signs it might be time to talk to someone, and where to go.",
        list: [
          "Feeling low or hopeless most days for two weeks or more",
          "No longer enjoying things you usually like",
          "Struggling to sleep, eat or get through the day",
          "Feeling very anxious, panicky or on edge most of the time",
          "Pulling away from people, or drinking more to cope",
          "Your clinic's counsellor is a good first step. Every licensed UK clinic must offer counselling.",
          "Your GP can talk through support and treatment options.",
          "In England you can refer yourself to NHS Talking Therapies for free. Search “NHS Talking Therapies” to find your local service.",
          "Fertility Network UK runs a free support line and support groups, online and in person.",
        ],
      },
      {
        heading: "If You Need Help Now",
        paragraphs: [
          "If you're struggling to cope, or thinking about harming yourself, you don't have to wait. Call Samaritans free on 116 123, any time, day or night. You can also call 111 and choose the mental health option. In an emergency, call 999 or go to A&E.",
        ],
      },
    ],
  },
  {
    id: "for-supporters",
    title: "For Supporters: How to Help",
    subtitle: "For partners, friends and family who want to get it right.",
    image: supportersArt,
    sections: [
      {
        heading: "You Matter Here Too",
        paragraphs: [
          "Whether you're a partner, a friend, a parent or a sibling, you can make a real difference. You don't need to have the perfect words or know all the medical details. Showing up, listening and paying attention goes a long way.",
          "This guide covers what IVF involves, how to help at each stage, what to say (and what to avoid), and how to look after yourself too.",
        ],
      },
      {
        heading: "What They're Going Through",
        summary: "A quick picture of the physical and emotional side.",
        list: [
          "Daily injections, often at set times, for around two weeks or more.",
          "Hormones that can cause bloating, headaches, tiredness and big mood swings.",
          "Frequent early-morning scans and blood tests, often at short notice.",
          "An egg collection under sedation, and an embryo transfer.",
          "Long waits for phone calls about eggs, embryos and results.",
          "The worry, hope and grief that come with all of it, sometimes in a single day.",
        ],
      },
      {
        heading: "How to Help, Stage by Stage",
        summary: "From the first injection to test day.",
        list: [
          "Starting injections: learn how they're done, offer to help or just keep them company. Put the times in your phone too.",
          "Stimulation: expect tiredness and mood swings. Take on more of the cooking, shopping and chores.",
          "Egg collection day: they'll need a lift home and someone with them for 24 hours. Have comfy food, a hot water bottle and painkillers ready.",
          "Waiting for lab calls: be around for the calls if you can. The numbers can be hard to hear.",
          "Transfer day: go along if you can. Plan a calm, cosy evening afterwards.",
          "The two-week wait: keep them gently busy, and avoid asking “How are you feeling?” every hour. Plan small nice things.",
          "Test day: be there, whatever the result. Clear the rest of the day if you can.",
          "If it doesn't work: you don't need to fix it. Sit with them, let them be sad, and help with the practical things.",
        ],
      },
      {
        heading: "Practical Ways to Help",
        list: [
          "Learn the plan: key dates, appointments and medicine times. The shared calendar in the app helps.",
          "Offer lifts to appointments, or sit in the waiting room.",
          "Keep the fridge stocked with easy meals and snacks.",
          "Pick up prescriptions or chase medicine deliveries.",
          "Be the one who answers other people's questions, if that would help.",
          "Remember the big days, and check in before and after them.",
        ],
      },
      {
        heading: "This Week, I'll…",
        paragraphs: ["Pick a few small things to do this week. Tick them off as you go. They reset every Monday."],
      },
      {
        heading: "What to Say, and What Not To",
        summary: "Kind words, and phrases that can sting.",
        list: [
          "Try: “I'm here, whatever you need.”",
          "Try: “How are you feeling today?” or “Do you want to talk about it, or have a distraction?”",
          "Try: “This is really hard, and you're doing so well.”",
          "Try: “I don't know what to say, but I love you.”",
          "Avoid: “Just relax and it'll happen.” Stress doesn't cause IVF to fail.",
          "Avoid: “At least…” (at least you have embryos, at least you can try again).",
          "Avoid: stories about someone who got pregnant on holiday, or after they stopped trying.",
          "Avoid: “Any news?” Let them tell you when they're ready.",
          "Avoid: advice like diets, supplements or positions, unless they've asked for it.",
        ],
      },
      {
        heading: "For Partners",
        summary: "It's your journey too.",
        list: [
          "You're allowed to have big feelings too: worry, sadness, helplessness, frustration.",
          "Go to as many appointments as you can, and ask your own questions.",
          "If a sperm sample is needed, follow the clinic's instructions on abstinence and timing.",
          "Share the mental load: booking, ordering medicines and remembering dates.",
          "Find someone to talk to who isn't your partner, like a friend, a counsellor or a support group.",
        ],
      },
      {
        heading: "For Friends and Family",
        summary: "How to be there without overstepping.",
        list: [
          "Follow their lead on how much they want to share, and keep it private.",
          "Keep inviting them to things, but make it easy to say no.",
          "Be gentle when sharing your own pregnancy news. Tell them privately, ideally by message, so they can react in their own time.",
          "A card, a meal or a text on a hard day can mean a lot.",
        ],
      },
      {
        heading: "Look After Yourself",
        paragraphs: [
          "Supporting someone through IVF can be tiring, worrying and lonely. You can't pour from an empty cup. Make time for sleep, exercise and people who support you.",
          "Clinic counselling is open to partners, and Fertility Network UK has support for partners, friends and family too.",
        ],
      },
    ],
  },
  {
    id: "intimacy",
    title: "Sex and Intimacy During Treatment",
    subtitle: "Keeping close when treatment takes over.",
    image: intimacyArt,
    sections: [
      {
        heading: "Why It Can Feel Different",
        paragraphs: [
          "When conceiving becomes a medical process, sex can start to feel like a task, or like a reminder of what's hard. Hormones, tiredness and worry can all affect desire. This is really common, and it usually passes.",
        ],
      },
      {
        heading: "What Clinics Usually Say",
        summary: "Times you may be asked to avoid sex.",
        list: [
          "Sex is usually fine during most of treatment, unless your clinic says otherwise.",
          "During stimulation, your ovaries get bigger and can feel tender. Some clinics advise avoiding sex from part-way through stimulation until after collection.",
          "If a sperm sample is needed, the clinic will ask for a few days without ejaculating beforehand.",
          "Some clinics advise avoiding sex for a few days after transfer. Others don't. Follow your own clinic's advice.",
        ],
      },
      {
        heading: "Staying Close",
        list: [
          "Closeness doesn't have to mean sex. Cuddles, massages and time in bed chatting all count.",
          "Plan time together that's nothing to do with treatment.",
          "Talk about how you're each feeling, without pressure to fix it.",
          "If things feel stuck, a counsellor or psychosexual therapist can help. Your GP or clinic can point you in the right direction.",
        ],
      },
    ],
  },
  {
    id: "everyday-life",
    title: "Exercise and Everyday Life",
    subtitle: "Work, exercise, travel and everyday questions during IVF.",
    image: everydayArt,
    sections: [
      {
        heading: "Exercise",
        list: [
          "Gentle exercise like walking, swimming and yoga is usually fine for most of treatment.",
          "During stimulation and after collection, avoid high-impact or twisting exercise, like running, HIIT or contact sports. Larger ovaries can, rarely, twist.",
          "After transfer, carry on with gentle activity. Bed rest isn't needed.",
          "If something hurts, stop, and check with your clinic.",
        ],
      },
      {
        heading: "Work",
        summary: "Telling your employer and taking time off.",
        list: [
          "You don't have to tell your employer you're having IVF, but it can make time off easier to arrange.",
          "Once you're pregnant, including after an embryo transfer, you have legal protection from unfair treatment at work.",
          "The Time off planner in the app can help you work out which days you'll need, and write a message to your manager.",
        ],
      },
      {
        heading: "Everyday Questions",
        list: [
          "Avoid hot tubs, saunas and very hot baths during treatment and the two-week wait.",
          "Keep caffeine under 200mg a day, and cut down on or stop alcohol.",
          "Most medicines and supplements should be checked with your clinic or pharmacist first, including herbal remedies.",
          "Travel is usually fine, but plan around appointments that can change at short notice. Check advice before travelling abroad.",
          "Keep your medicines at the right temperature when you're out. A cool bag helps.",
        ],
      },
    ],
  },
  {
    id: "hard-days",
    title: "Christmas and Other Hard Days",
    subtitle: "Getting through celebrations, announcements and difficult dates.",
    image: hardDaysArt,
    sections: [
      {
        heading: "Why Some Days Hurt More",
        paragraphs: [
          "Christmas, Mother's Day, Father's Day, baby showers, christenings and pregnancy announcements can all bring up big feelings. So can dates that matter to you, like a due date that never came. Feeling sad, jealous or angry doesn't make you a bad person.",
        ],
      },
      {
        heading: "Before the Day",
        list: [
          "Decide together what you can manage, and what you'd rather skip.",
          "It's okay to say no, leave early, or join for just part of the day.",
          "Agree a signal with each other for when you need a break or want to go.",
          "Have a short answer ready for nosy questions, like “Not yet, but how's your year been?”",
          "Ask a trusted relative to steer conversations away from babies, if that would help.",
        ],
      },
      {
        heading: "Pregnancy Announcements",
        summary: "When someone close to you shares their news.",
        list: [
          "It's okay to be happy for them and sad for yourself at the same time.",
          "You can reply by message, in your own time, rather than reacting face to face.",
          "Mute social media accounts for a while if you need to.",
        ],
      },
      {
        heading: "Make Space for Yourselves",
        list: [
          "Plan something just for the two of you, or for you on your own.",
          "Start a new tradition that feels good right now.",
          "If you're grieving a loss, mark the day in your own way, such as a walk, a candle or a quiet moment.",
        ],
      },
    ],
  },
  {
    id: "pregnancy-after-ivf",
    title: "Pregnancy After IVF",
    subtitle: "Early scans, moving to NHS maternity care, and mixed feelings.",
    image: pregnancyArt,
    sections: [
      {
        heading: "The First Few Weeks",
        list: [
          "Keep taking your medicines until the clinic says to stop. Progesterone often carries on until around 10 to 12 weeks.",
          "Your clinic will usually offer an early scan a few weeks after the positive test, to check the pregnancy is in the womb and to look for a heartbeat.",
          "Keep taking folic acid until 12 weeks, and vitamin D throughout.",
        ],
      },
      {
        heading: "Moving to Maternity Care",
        summary: "When you'll leave the clinic and meet a midwife.",
        list: [
          "After the early scan, your clinic will usually discharge you to your GP or midwife.",
          "Contact your GP or refer yourself to your local maternity service as soon as you can. The NHS recommends your booking appointment by 10 weeks.",
          "Tell your midwife you conceived with IVF, and about any medicines you're still taking.",
          "You'll be offered the usual NHS scans, including the 12-week dating scan and the 20-week scan.",
        ],
      },
      {
        heading: "If You Have Bleeding or Pain",
        paragraphs: [
          "Light spotting can be common in early pregnancy, but always get it checked. Contact your clinic, or your local Early Pregnancy Unit. Your GP or 111 can give you the number. For severe pain or heavy bleeding, call 999.",
        ],
      },
      {
        heading: "Mixed Feelings Are Normal",
        paragraphs: [
          "After a long journey, many people find it hard to relax into pregnancy. You might feel joy and fear at the same time, or feel guilty for not feeling happier. This is very common.",
          "Your midwife, GP or clinic counsellor can help. Tommy's has information and support for pregnancy after fertility treatment and loss.",
        ],
      },
    ],
  },
];
