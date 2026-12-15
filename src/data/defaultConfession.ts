import type { ConfessionConfig } from '../types/confession';

export const DEFAULT_CONFESSION: ConfessionConfig = {
  crushName: 'Mei Xiang',
  senderName: 'Mr.Right',
  questTitle: 'A Little Quest For Your Heart',
  openingNote:
    "We've been texting for a while now, and honestly, seeing your name light up my screen has quietly become my favorite part of every single day. I built this to ask for a chance to taking care of you.",
  quizQuestions: [
    {
      id: 'q1',
      prompt: 'What is your Zodiac Sign?',
      memoryHint: 'Chapter 1 · Late-Night Texts',
      options: [
        {
          id: 'q1a',
          label: 'Leo',
          reaction: 'We are soulmate',
          heartsBonus: 20,
        },
        {
          id: 'q1b',
          label: 'Pisces',
          reaction: 'We are soulmate',
          heartsBonus: 20,
        },
        {
          id: 'q1c',
          label: "I don't have one",
          reaction: 'We are soulmate',
          heartsBonus: 20,
        },
        {
          id: 'q1d',
          label: 'Others',
          reaction: 'We are soulmate',
          heartsBonus: 25,
        },
      ],
    },
    {
      id: 'q2',
      prompt: 'How was your Exam?',
      memoryHint: 'Chapter 2 · Little Details',
      options: [
        {
          id: 'q2a',
          label: 'Easy',
          reaction: "I know you're smart",
          heartsBonus: 20,
        },
        {
          id: 'q2b',
          label: 'Just a piece of cake',
          reaction: 'My smart Crush',
          heartsBonus: 20,
        },
        {
          id: 'q2c',
          label: 'I killed it',
          reaction: "but don't kill me",
          heartsBonus: 25,
        },
        {
          id: 'q2d',
          label: 'Honestly, all of the above',
          reaction: 'I knew it !!!',
          heartsBonus: 25,
        },
      ],
    },
    {
      id: 'q3',
      prompt: 'What kind of men that you like?',
      memoryHint: 'Chapter 3 · Next Adventure',
      options: [
        {
          id: 'q3a',
          label: 'Handsome, Good Height',
          reaction: "I have some confidence, I'm 170cm at least not an average",
          heartsBonus: 20,
        },
        {
          id: 'q3b',
          label: 'Rich, Having a car',
          reaction:
            "Nah I just start from scratch give me 5 years at least now I'm sure I work hard can affort everthing you wanted to eat",
          heartsBonus: 25,
        },
        {
          id: 'q3c',
          label:
            'Someone who can handle my 100 moods and will love me for the rest of his life',
          reaction: 'I can work under pressure no worry and 100% into you',
          heartsBonus: 20,
        },
        {
          id: 'q3d',
          label: 'All above',
          reaction: "That's me I'll try my best",
          heartsBonus: 25,
        },
      ],
    },
    {
      id: 'q4',
      prompt: 'What kind of place you love to go again or try?',
      memoryHint: 'Chapter 4 · Heart Check',
      options: [
        {
          id: 'q4a',
          label: 'Korean Cafe [Hanok]',
          reaction: "It near my place let's go",
          heartsBonus: 25,
        },
        {
          id: 'q4b',
          label: 'Japanese restaurant',
          reaction: "I'll take you there",
          heartsBonus: 20,
        },
        {
          id: 'q4c',
          label: 'Korean restaurant',
          reaction: "I'll take you there",
          heartsBonus: 25,
        },
        {
          id: 'q4d',
          label: 'Hotpot',
          reaction: "I love it too let's go",
          heartsBonus: 25,
        },
      ],
    },
    {
      id: 'q_1797289971814',
      prompt: 'Do you think we can continue?',
      memoryHint: 'Chapter 5 · Our Story',
      options: [
        {
          id: 'q_1797289971814_a',
          label: 'I need sometime',
          reaction: 'you are always have it with me',
          heartsBonus: 20,
        },
        {
          id: 'q_1797289971814_b',
          label: "You're not my type",
          reaction: "That's Sad but I won't give up",
          heartsBonus: 20,
        },
        {
          id: 'q_1797289971814_c',
          label: "I don't know you yet, Let see first",
          reaction: "I'm ready to answer every question",
          heartsBonus: 25,
        },
      ],
    },
  ],
  heartGauges: [
    {
      id: 'comfort',
      question: 'How comfortable do you feel talking with me?',
      lowLabel: 'Warming up',
      highLabel: 'Feels like home',
    },
    {
      id: 'butterflies',
      question: 'Have you ever feel good about me?',
      lowLabel: 'Nice surprise',
      highLabel: 'Instant smile',
    },
    {
      id: 'future',
      question: 'How excited are you to make way more memories together?',
      lowLabel: 'Curious',
      highLabel: 'Cannot wait',
    },
  ],
  vibeOptions: [
    'Good morning texts',
    'Late-night talks',
    'Sharing playlists',
    'Dating',
    'Cozy movie nights',
    'Being goofy together',
  ],
  confessionLetter:
    "You was so sad I don't know what you've been through but I'm here to heal your heart to hold your hand for the rest of my life, give me a chance to walk into your life and I'll try my best as I can and Love you as much as I can, I'm not good enough now but I'll make sure to be your provider, supporter and your safest place. I love You !!!",
  finalQuestion: 'Will you be my Girlfriend?',
  yesHeadline: 'She Said Yes!',
  yesSubmessage:
    "Best quest cleared in history. Send your keepsake card back so I can see every answer you picked — and let's plan our first official date!",
  sheetWebhookUrl:
    'https://script.google.com/macros/s/AKfycby9YPHaKWZDHypUgLkISbBqasU6qWEDq0eOqnEKkIUOWy5LS-WDVLJwCfClirRYPiMB/exec',
};

export const TEASE_REPLIES: string[] = [
  'Wait — my tiny pixel heart just skipped a beat! Try again?',
  'What if I promise you first pick on every movie and playlist?',
  'Look up at the two pixel characters in the snow... they are cheering for us!',
];
