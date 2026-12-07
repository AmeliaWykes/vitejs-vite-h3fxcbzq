/** Ready-made messages people can copy and send to family, friends and work. */
export interface MessageGroup {
  id: string;
  label: string;
  messages: string[];
}

export const MESSAGE_GROUPS: MessageGroup[] = [
  {
    id: "telling",
    label: "Telling people",
    messages: [
      "We wanted you to know we're having fertility treatment at the moment. We're not sharing details, but it means a lot to have you in our corner.",
      "Just so you know, we've started IVF. We'd rather not be asked for updates. We'll let you know when there's something to share.",
      "I'm going through fertility treatment, so I might be a bit quieter than usual for a while. Nothing you've done, I promise.",
      "We're having treatment to try for a baby. We're telling a few people we trust, and you're one of them.",
      "I wanted to tell you myself: we're having IVF. Please keep it between us for now.",
    ],
  },
  {
    id: "space",
    label: "Asking for space",
    messages: [
      "Thank you for asking, but we're keeping things private for now. We'll share more when we're ready.",
      "Please don't ask how treatment's going. It's easier for us to bring it up when we want to.",
      "I'm not up for talking about it today, but I'd love to hear about your week instead.",
      "We're taking a break from talking about treatment this weekend. Can we just have a normal catch-up?",
      "I know you mean well, but advice is hard to hear right now. A hug is all I need.",
      "We've decided not to share test dates, so nobody's waiting on news. Thank you for understanding.",
    ],
  },
  {
    id: "help",
    label: "Asking for help",
    messages: [
      "Could you give me a lift to the clinic on [day]? I'm not allowed to drive home afterwards.",
      "Would you mind checking in on me on [day]? It's a big one, and I'd love to hear from you.",
      "We'd really appreciate a meal or two this week. Treatment's taking it out of us.",
      "Fancy a walk this weekend? I could do with some fresh air and a chat about anything else.",
      "If you want to help, a message saying you're thinking of us means more than you know.",
      "Could you take the dog / do the school run on [day]? We've got an appointment.",
    ],
  },
  {
    id: "plans",
    label: "Changing plans",
    messages: [
      "I'm so sorry to cancel. Treatment's been tough this week and I need a quiet night. Can we rearrange?",
      "I'd love to come, but I might need to leave early or cancel last minute because of appointments. Is that okay?",
      "I'm not drinking at the moment, so I'll be on the soft drinks. No need to make a fuss.",
      "I'm going to sit this one out, but I'm thinking of you and hope it's a lovely day.",
      "Can we do something low-key instead? I'm not up for a big night, but I'd love to see you.",
    ],
  },
  {
    id: "news",
    label: "Pregnancy news",
    messages: [
      "Congratulations, I'm genuinely happy for you. I might be a bit quiet for a while, and it's nothing to do with you.",
      "I'm so pleased for you. Would you mind telling me any baby news by message for now? It helps me take it in my own time.",
      "I'm going to skip the baby shower this time, but I'll send something lovely. I hope you understand.",
      "Thank you for telling me gently. It means a lot that you thought about how I'd feel.",
    ],
  },
  {
    id: "hard",
    label: "After hard news",
    messages: [
      "This round didn't work. We're heartbroken and need a bit of time. We'll be in touch when we're ready.",
      "We had some sad news this week. We don't want to talk about it yet, but we wanted you to know.",
      "Thank you for your messages. We're reading them all, even if we're not replying.",
      "We're not ready for questions, but we'd love some company. Could you just come round?",
      "Please don't say \"at least\" or \"next time\". Just being here is enough.",
    ],
  },
  {
    id: "thanks",
    label: "Saying thank you",
    messages: [
      "Thank you for everything you've done for us lately. It's made a really hard time easier.",
      "I don't say it enough, but your messages have kept me going. Thank you.",
      "Thank you for never asking too many questions and just being there.",
      "We couldn't have got through this week without you. Thank you.",
    ],
  },
  {
    id: "work",
    label: "Work",
    messages: [
      "I have a medical appointment on [day] at [time]. I'll make up the time / keep you posted if it changes.",
      "I'm having some medical treatment over the next few weeks, which may mean a few short-notice appointments. I'd appreciate keeping this confidential.",
      "I'm having IVF and wanted to let you know in case I need some flexibility. Could we have a quick chat about our fertility policy?",
      "I'm not feeling well today and won't be in. I expect to be back on [day].",
    ],
  },
];

/** What to suggest at the end of each article. */
export const READ_NEXT: Record<string, string[]> = {
  "injection-tips": ["egg-collection-day", "mental-health"],
  "egg-collection-day": ["two-week-wait", "frozen-transfer"],
  "frozen-transfer": ["two-week-wait", "mental-health"],
  "two-week-wait": ["hard-days", "pregnancy-after-ivf"],
  "pregnancy-after-ivf": ["mental-health", "for-supporters"],
  "hard-days": ["mental-health", "talking-together"],
  "mental-health": ["talking-together", "everyday-life"],
  "for-supporters": ["family-friends", "talking-together"],
  "family-friends": ["for-supporters", "everyday-life"],
  "talking-together": ["intimacy", "mental-health"],
  intimacy: ["talking-together", "everyday-life"],
  "everyday-life": ["mental-health", "family-friends"],
  "iui-guide": ["clinic-questions", "two-week-wait"],
  "clinic-questions": ["injection-tips", "egg-collection-day"],
};
