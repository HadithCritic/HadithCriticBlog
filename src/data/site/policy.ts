/* The privacy policy and terms shown on /legal. Each statement about data was
   checked against the code: the contact form (src/pages/contact.astro), the
   subscribe endpoint (src/pages/api/subscribe.ts), the fonts in BaseLayout,
   the video embeds, and the readers' localStorage keys. If one of those
   changes, change this page, its version and its date in the same commit.

   Clause ids are public anchors: keep them. */

export const POLICY_VERSION = '4.0';
export const POLICY_DATE = { iso: '2026-12-21', text: 'December 21, 2026' };

/** One line of the summary: an activity, what it involves, who gets it, and the way out. */
export type DataUse = { id: string; when: string; what: string; who: string; undo: string };

export const DATA_USES: DataUse[] = [
  {
    id: 'reading',
    when: 'read a page',
    what: 'Your IP address and browser type, as on any website',
    who: 'Cloudflare, which hosts the site, and Google, which serves its fonts',
    undo: 'HadithCritic keeps no record of it'
  },
  {
    id: 'settings',
    when: 'change reading settings',
    what: 'Text size, page tone, language, highlights and your last place in a book',
    who: 'Nobody. They stay in your browser',
    undo: 'Clear this site\u2019s data in your browser'
  },
  {
    id: 'writing',
    when: 'write to HadithCritic',
    what: 'Your name, email address, topic and message',
    who: 'Web3Forms, which delivers the message',
    undo: '<a href="/contact/">Ask for it to be deleted</a>'
  },
  {
    id: 'subscribing',
    when: 'subscribe by email',
    what: 'Your email address',
    who: 'Resend, which keeps the list and sends the emails',
    undo: 'Use the unsubscribe link in any email'
  },
  {
    id: 'watching',
    when: 'play a video',
    what: 'Your IP address and what you watch',
    who: 'YouTube, once you press play',
    undo: 'Your YouTube settings apply'
  }
];

/** `body` is trusted HTML, one string per paragraph. */
export type Clause = { id: string; name: string; body: string[] };
export type PolicySection = { id: string; title: string; clauses: Clause[] };

export const POLICY: PolicySection[] = [
  {
    id: 'privacy',
    title: 'Privacy',
    clauses: [
      {
        id: 'no-accounts',
        name: 'No accounts',
        body: ['There is nothing to sign up for. Every study, translation and tool on this site is open to everyone, and the site keeps no reader profiles and no record of what you read.']
      },
      {
        id: 'contact-transmission',
        name: 'The contact form',
        body: [
          'The form asks for your name, your email address, a topic and your message. Web3Forms delivers them to HadithCritic and may keep a copy under its own settings. HadithCritic keeps a message only as long as it takes to answer it or to act on a correction.',
          'Please leave passwords, payment details and identity documents out of it.'
        ]
      },
      {
        id: 'newsletter',
        name: 'Email about new studies',
        body: [
          'If you subscribe, your email address goes to Resend, which stores the list and sends the emails: one when a study is published, and nothing else. You can unsubscribe at any time.',
          'To keep automated sign-ups out, attempts are counted by IP address for a minute at a time.'
        ]
      },
      {
        id: 'cookies-storage',
        name: 'Cookies and saved settings',
        body: [
          'The site sets no cookies and loads no advertising or analytics code.',
          'The readers save your choices (text size, page tone, language, highlights and your last place in a book) in your browser\u2019s own storage. They are not sent anywhere, and you can clear them at the <a href="#summary">top of this page</a>.'
        ]
      },
      {
        id: 'outside-services',
        name: 'Services that see your IP address',
        body: [
          'Cloudflare hosts the site, so every request passes through it. The fonts come from Google Fonts, so your browser also contacts Google when it loads a page.',
          'The front page and some studies show preview images that come from YouTube. The video player loads only when you press play, from YouTube\u2019s privacy-enhanced address (youtube-nocookie.com). From then on YouTube\u2019s own terms and cookies apply.'
        ]
      },
      {
        id: 'data-erasure',
        name: 'Deleting what you sent',
        body: ['Ask through the <a href="/contact/">contact form</a> at any time, and your messages, or your address on the mailing list, will be deleted without delay.']
      },
      {
        id: 'security-infrastructure',
        name: 'Security',
        body: ['The site is served only over HTTPS, from Cloudflare\u2019s network. No connection is ever completely secure, and no service is always available.']
      }
    ]
  },
  {
    id: 'terms',
    title: 'Using the site',
    clauses: [
      {
        id: 'archive-scope',
        name: 'What this site is',
        body: ['HadithCritic is an independent publication of textual and historical criticism of early Islamic literature. It is not a religious authority, it does not issue fatwas, and nothing here is legal advice.']
      },
      {
        id: 'network-conduct',
        name: 'What you may do',
        body: [
          'You may read, link to and cite anything here, and download it for your own reference. You may not scrape the site in a way that slows it down, try to get around its security, or present its research as your own.',
          'Search engines and AI systems may index the site and use it, including for training, as <a href="/robots.txt">robots.txt</a> sets out. They are asked to cite the page they draw on.'
        ]
      },
      {
        id: 'original-material',
        name: 'Original work',
        body: [
          'The essays, transmission diagrams, datasets, tools and design are the intellectual property of HadithCritic. You are welcome to quote, review and cite them, with credit and a link to the page.',
          'Mirroring the site for commercial use, republishing its content automatically or reproducing it in bulk needs written permission first.'
        ]
      },
      {
        id: 'classical-sources',
        name: 'Classical texts',
        body: ['The site quotes, translates and annotates manuscripts and classical Arabic works for criticism, teaching and historical research, under academic fair dealing. If you hold the rights to an excerpt and believe it goes beyond that, <a href="/contact/">write to HadithCritic</a> and it will be reviewed.']
      }
    ]
  },
  {
    id: 'citation',
    title: 'Accuracy',
    clauses: [
      {
        id: 'evidentiary-ethos',
        name: 'How claims are judged',
        body: ['Verification over reputation: a report is judged by its text, its chains of transmission and its dates, not by the standing of the book or the scholar that carries it. The studies cite their sources so that you can check each claim.']
      },
      {
        id: 'errata-peer-review',
        name: 'Corrections',
        body: ['If a citation, a transliteration, an attribution or a date is wrong, <a href="/contact/?topic=Correction#contact-form">send the correction</a> with the source that shows it. Once confirmed, it is made in the study itself, openly and with credit.']
      },
      {
        id: 'external-repositories',
        name: 'Links to other sites',
        body: ['The site links to libraries, GitBooks, videos and other sites for reference. HadithCritic does not control them and is not responsible for what they publish or whether they stay online. Their own terms apply there.']
      }
    ]
  },
  {
    id: 'disclaimers',
    title: 'Limits',
    clauses: [
      {
        id: 'no-warranty',
        name: 'No warranty',
        body: ['Everything here is offered as it is and as available, for study and education. The work is done with care, but there is no guarantee that it is free of error, beyond dispute or always online.']
      },
      {
        id: 'liability-limits',
        name: 'Liability',
        body: ['To the fullest extent the law allows, HadithCritic, its contributors and its operators are not liable for any direct, indirect or consequential damages that come from using this site or from being unable to use it.']
      },
      {
        id: 'revision-protocol',
        name: 'Changes to this policy',
        body: ['This page changes when the site does. A change takes effect when it is published, with a new version and date at the top. If you go on using the site after that, you accept the new version.']
      }
    ]
  }
];
