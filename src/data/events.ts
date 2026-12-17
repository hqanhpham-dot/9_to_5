import type { EventDef } from '../game/systems/chaos';

export const EVENTS: EventDef[] = [
  // ---------------- corporate ----------------
  {
    id: 'boss_watching', category: 'corporate', chapters: ['inbox', 'finance', 'report'], weight: 2,
    run: async (c) => {
      await c.approach('derek');
      await c.say('derek', 'Don\'t mind me. Just... observing. Organically. Like a nature documentary.');
      const i = await c.choose([
        { label: 'Look busy. Type very loudly.' },
        { label: 'Show him what you\'re actually working on' },
        { label: 'Turn around and stare back' },
      ]);
      if (i === 0) { c.apply({ energy: -3, reputation: 2 }); await c.say('derek', 'Wow. The sound of productivity.', 'happy'); }
      else if (i === 1) {
        if (c.state.stats.performance >= 45) { c.apply({ performance: 2, reputation: 3 }); await c.say('derek', 'Oh, this is actually good. Carry on. I was never here.', 'happy'); }
        else { c.apply({ reputation: -1 }); await c.say('derek', 'Interesting. Interesting. Let\'s... keep iterating.'); }
      } else { c.apply({ chaos: 4 }); c.emote('derek', 'sweat'); await c.say('derek', 'Okay! Great chat. Love the eye contact.', 'shock'); }
      c.goHome('derek');
    },
  },
  {
    id: 'calendar_invite', category: 'corporate', weight: 1.2, when: (s) => s.has('meetingShouldBeEmail') || s.has('fewerMeetings') || s.chapter !== 'inbox',
    run: async (c) => {
      c.sfx('ding');
      await c.say('system', 'New calendar invite from Derek: "Sync about the sync." 3:00 PM to 3:05 PM. Location: everywhere.');
      if (c.state.has('fewerMeetings')) await c.say('system', 'Note: "Someone suggested fewer meetings, so let\'s meet about it!"');
      const i = await c.choose([{ label: 'Accept' }, { label: 'Decline politely' }, { label: 'Tentative. Forever.' }]);
      if (i === 0) c.apply({ energy: -3, reputation: 2 });
      else if (i === 1) { c.apply({ energy: 2, set: { declinedInvite: true } }); await c.say('narrator', 'Declined. Derek\'s calendar now has a small hole in it. He will be fine.'); }
      else { c.apply({ chaos: 3, add: { corporateSpeak: 1 } }); await c.say('narrator', 'The power move of office life. Derek will never know where he stands.'); }
    },
  },
  {
    id: 'ceo_walkby', category: 'corporate', weight: 1.5, when: (s) => s.stats.chaos >= 40 && !s.has('ceoMet'),
    run: async (c) => {
      const s = c.state;
      await c.approach('whitlock');
      await c.say('whitlock', 'So you\'re the new one. I\'ve heard things. Wonderful, chaotic things.');
      const i = await c.choose([
        { label: '"All true. And I\'m just getting started."' },
        { label: '"I can explain."' },
        { label: '"Have you tried the coffee soup?"' },
      ]);
      if (i === 0) { c.apply({ add: { ceoPoints: 1 }, chaos: 3 }); await c.say('whitlock', 'Good. Most people here are just getting finished.', 'happy'); }
      else if (i === 1) { c.apply({ reputation: 1 }); await c.say('whitlock', 'Please don\'t. Explaining is how meetings start.'); }
      else { c.apply({ add: { ceoPoints: s.has('soup') ? 1 : 0 } }); await c.say('whitlock', s.has('soup') ? 'Tomato? Every Tuesday. It\'s my machine. I\'m glad someone found it.' : 'Coffee soup. I\'ll have someone look into that. That someone will be you.', s.has('soup') ? 'happy' : 'neutral'); }
      s.set('ceoMet');
      c.goHome('whitlock');
    },
  },
  {
    id: 'surprise_team_building', category: 'corporate', chapters: ['emergency', 'report'], weight: 1,
    run: async (c) => {
      await c.approach('sunny');
      await c.say('sunny', 'SURPRISE team-building! Two truths and a lie! In the hallway! Right now! Five minutes!', 'happy');
      const i = await c.choose([{ label: 'Join in' }, { label: '"I\'m in the middle of something."' }]);
      if (i === 0) {
        await c.say('player', 'I like spreadsheets. I\'ve never been late. I\'m having a great day.');
        await c.say('sunny', 'The lie is... you like spreadsheets! No? All three? Oh no.', 'shock');
        c.apply({ reputation: 4, energy: -4, minutes: 10 });
      } else { c.apply({ reputation: -1, set: { declinedTeamBuilding: true } }); await c.say('sunny', 'Totally! Next time! There\'s always a next time. I\'ll make sure of it.'); }
      c.goHome('sunny');
    },
  },
  // ---------------- follow-ups (scheduled only) ----------------
  {
    id: 'reply_all_storm', category: 'corporate', weight: 0,
    run: async (c) => {
      c.sfx('chat');
      c.chat('Sunny', 'Friendly reminder that reply-all is a privilege, not a right! 💛');
      c.chat('Accounts', 'Thanks!');
      c.chat('Mei', 'If one more person replies "Thanks" I am moving to the woods.');
      c.apply({ chaos: 3 });
    },
  },
  {
    id: 'rumor_reaches_derek', category: 'corporate', weight: 0,
    run: async (c, e) => {
      await c.approach('derek');
      await c.say('derek', 'So. Funny thing. Theo just congratulated me on my "new boss." From Strategy?', 'shock');
      const i = await c.choose([
        { label: '"That was me. Rosa told me, I told Theo. Sorry."' },
        { label: '"Rosa started it."' },
        { label: '"Strategy is everywhere, Derek."' },
      ]);
      if (i === 0) { c.apply({ reputation: 2, chaos: -3 }); await c.say('derek', 'Honesty. I respect that. Weirdly, I respect that.'); }
      else if (i === 1) { c.apply({ reputation: -3, add: { villain: 1 } }); await c.say('derek', 'Of course she did.', 'tired'); }
      else { c.apply({ chaos: 4, add: { corporateSpeak: 1 } }); await c.say('derek', 'That\'s... true. That\'s deep. I\'m going to sit with that.', 'shock'); }
      e.schedule('hr_chat', 30);
      c.goHome('derek');
    },
  },
  {
    id: 'hr_chat', category: 'corporate', weight: 0,
    run: async (c) => {
      await c.approach('sunny');
      await c.say('sunny', 'Hi! Nothing\'s wrong! This is a totally normal check-in about... rumors!', 'happy');
      await c.say('sunny', 'On a scale from "sunshine" to "thunderstorm," how would you rate your gossip today?');
      const i = await c.choose([{ label: '"Light drizzle."' }, { label: '"Full thunderstorm. I regret nothing."' }, { label: '"I\'ll do better. Honestly."' }]);
      if (i === 0) c.apply({ reputation: -1 });
      else if (i === 1) { c.apply({ chaos: 6, reputation: -3, add: { villain: 1 } }); await c.say('sunny', 'Okay! I\'ve written that down! In pen!', 'shock'); }
      else { c.apply({ reputation: 3, chaos: -4 }); await c.say('sunny', 'Growth! I love growth! I\'m giving you a sticker.', 'happy'); }
      c.goHome('sunny');
    },
  },
  {
    id: 'yogurt_hunt', category: 'personal', weight: 0,
    run: async (c) => {
      c.chat('Derek', 'Whoever took my yogurt: I\'m not mad. I\'m disappointed. And mad.');
      await c.approach('derek');
      await c.say('derek', 'You didn\'t happen to see a yogurt? Strawberry? It had my name on it. Three times.', 'sad');
      const i = await c.choose([{ label: '"That was me. I\'m sorry. It was incredible."' }, { label: '"I think Theo had a yogurt."' }, { label: '"What\'s a yogurt?"' }]);
      if (i === 0) { c.apply({ reputation: 1, chaos: -3 }); await c.say('derek', 'Honesty. Okay. You owe me two. That\'s the yogurt tax.'); }
      else if (i === 1) { c.apply({ chaos: 4, add: { villain: 1 } }); c.emote('derek', 'anger'); await c.say('derek', 'THEO.', 'angry'); }
      else { c.apply({ chaos: 3 }); await c.say('derek', 'I don\'t have time to explain yogurt.', 'shock'); }
      c.goHome('derek');
    },
  },
  {
    id: 'duplicate_payment', category: 'finance', weight: 0,
    run: async (c) => {
      await c.approach('mei');
      await c.say('mei', 'Bagel Bros got paid twice. It was on the bank list this morning. Twice. Like the bagels.', 'tired');
      await c.say('mei', 'I\'ve asked for the money back. They sent a coupon.');
      c.apply({ performance: -4 });
      c.goHome('mei');
    },
  },
  // ---------------- finance ----------------
  {
    id: 'audit_request', category: 'finance', chapters: ['finance', 'emergency', 'report'], weight: 1.4,
    run: async (c) => {
      await c.approach('mei');
      await c.say('mei', 'The auditors sent a form. They want a signature from "anyone with a pulse." That\'s you.');
      const i = await c.choose([{ label: 'Sign it without reading' }, { label: 'Read it first', hint: 'Takes a while' }, { label: 'Hand it back to Mei' }]);
      if (i === 0) { c.state.inc('fraud'); c.apply({ chaos: 4 }); await c.say('mei', 'You just confirmed we own a yacht. We don\'t own a yacht.', 'shock'); }
      else if (i === 1) { c.apply({ performance: 4, minutes: 15, energy: -3 }); await c.say('mei', 'You found the typo on page six. The auditors will hate that. Good.', 'happy'); }
      else { c.apply({ reputation: -1 }); await c.say('mei', 'Coward. Fair.', 'tired'); }
      c.goHome('mei');
    },
  },
  {
    id: 'payroll_penny', category: 'finance', weight: 1,
    run: async (c) => {
      await c.approach('theo');
      await c.say('theo', 'My payslip says one cent. Zero dollars and one cent. Is that tax? Is that what tax is?', 'shock');
      const i = await c.choose([{ label: 'Help him check it' }, { label: '"Welcome to the workforce."' }]);
      if (i === 0) {
        await c.say('player', 'It\'s a test payment. Banks send a cent to check the account. Your real pay comes Friday.');
        await c.say('theo', 'Oh thank god. I already spent it. In my head.', 'happy');
        c.apply({ reputation: 3, energy: -2, add: { helpedTheo: 1 } });
      } else { c.apply({ chaos: 2 }); await c.say('theo', 'I hate the workforce.', 'sad'); }
      c.goHome('theo');
    },
  },
  // ---------------- personal ----------------
  {
    id: 'fall_asleep', category: 'personal', chapters: ['inbox', 'finance', 'emergency', 'report'], weight: 6, cooldown: 90,
    when: (s) => s.stats.energy <= 18,
    run: async (c) => {
      c.pose('player', 'tired', 0);
      c.emote('player', 'zzz', 2400);
      c.sfx('snore');
      await c.fade(() => c.apply({ energy: 15, minutes: 20, reputation: -2, add: { naps: 1 } }));
      c.pose('player', 'stand', 0);
      await c.say('narrator', 'You blink. It\'s twenty minutes later. There\'s a sticky note on your forehead: "cute. - Rosa"');
    },
  },
  {
    id: 'jitters', category: 'personal', weight: 3, when: (s) => s.num('coffee') >= 3,
    run: async (c) => {
      await c.say('narrator', 'Your left eye twitches. You\'ve answered three emails you haven\'t opened. You can hear colors.');
      c.apply({ chaos: 3, performance: 1 });
    },
  },
  {
    id: 'restroom', category: 'personal', weight: 0.6,
    run: async (c) => {
      await c.say('narrator', 'Nature calls. The good bathroom is occupied. It\'s always occupied. You take the long walk to the other one.');
      c.apply({ minutes: 8, energy: 1 });
    },
  },
  // ---------------- rare good things ----------------
  {
    id: 'free_pizza', category: 'positive', weight: 0.7,
    run: async (c) => {
      c.chat('Rosa', 'PIZZA IN THE PANTRY. leftover from the board lunch. GO GO GO');
      await c.say('narrator', 'You grab a slice before Theo finds out. It\'s cold. It\'s perfect.');
      c.apply({ energy: 12 });
    },
  },
  {
    id: 'quiet_moment', category: 'quiet', weight: 0.7,
    run: async (c) => {
      await c.say('narrator', 'For one whole minute, nobody needs anything from you. The air conditioning hums. It\'s beautiful.');
      c.apply({ energy: 5, chaos: -3 });
    },
  },
];

/** Ambient group chat lines. They get weirder as Chaos rises. */
export const CHAT_CALM: [string, string][] = [
  ['Sunny', 'Reminder: Fun Committee at 4! Attendance is mandatory (for fun)!'],
  ['Mei', 'Whoever is using the scanner, it is not a photocopier. It is a scanner.'],
  ['Theo', 'does anyone know the wifi password. asking for me'],
  ['Rosa', 'who keeps microwaving fish. we need to talk'],
  ['Derek', 'Great energy today team!!'],
];
export const CHAT_MESSY: [string, string][] = [
  ['Theo', 'is it normal that the printer said my name'],
  ['Rosa', 'something is going on and i will find out what'],
  ['Mei', 'Please stop sending me memes about invoices. They are not funny. They are accurate.'],
  ['Derek', 'Let\'s take this offline. (We are in a chat.)'],
  ['Sunny', 'Positive vibes only please!! (This is a warning.)'],
];
export const CHAT_CHAOS: [string, string][] = [
  ['Theo', 'GREG (my plant) IS WEARING SUNGLASSES?? who did this'],
  ['Rosa', 'the coffee machine just served soup. this is not a drill'],
  ['Derek', 'Why is there a fax coming in. We don\'t have a fax'],
  ['Unknown', 'hi i\'m the new printer firmware. i have feelings now'],
  ['Mei', 'I am going to stand in the stairwell for a while. Do not follow me.'],
];
