// Built-in template library. `boxes` are [x, y, width, height] fractions of the picture; "k" = black text for light panels.
// `online` is the name of the same format in Imgflip's list, used to order templates by popularity and avoid duplicates.

import type { TextArea } from './model.ts';

export interface Template {
  id: string;
  name: string;
  words: string;
  url: string;
  boxes?: TextArea[];
  online?: string;
  /** Position in the "New this month" row. */
  isNew?: number;
}

export const LOCAL: Template[] = [
  {
    id: 'afraid-to-ask-andy',
    name: 'Afraid to Ask Andy',
    words: 'parks and rec man in tie confused too late to ask chris pratt',
    url: new URL('../../assets/meme-templates/afraid-to-ask-andy.jpg', import.meta.url).href
  },
  {
    id: 'always-has-been',
    name: 'Always Has Been',
    words: "astronaut gun space earth wait it's all",
    boxes: [
      [0.05, 0.04, 0.55, 0.22],
      [0.5, 0.74, 0.48, 0.2]
    ],
    online: 'Always Has Been',
    url: new URL('../../assets/meme-templates/always-has-been.jpg', import.meta.url).href
  },
  {
    id: 'anakin-padme',
    name: 'Anakin and Padme',
    words: 'star wars couple field smiling worried for the better right four panel',
    boxes: [
      [0.02, 0.34, 0.46, 0.14],
      [0.52, 0.34, 0.46, 0.14],
      [0.52, 0.84, 0.46, 0.14]
    ],
    online: 'Anakin Padme 4 Panel',
    url: new URL('../../assets/meme-templates/anakin-padme.jpg', import.meta.url).href
  },
  {
    id: 'are-you-sleeping-brain',
    name: 'Are You Sleeping? Brain',
    words: 'brain awake in bed insomnia night thought comic',
    boxes: [
      [0.04, 0.04, 0.4, 0.14, 'k'],
      [0.53, 0.04, 0.26, 0.12, 'k'],
      [0.04, 0.53, 0.4, 0.13, 'k']
    ],
    url: new URL('../../assets/meme-templates/are-you-sleeping-brain.jpg', import.meta.url).href
  },
  {
    id: 'austin-powers-doctor-evil',
    name: 'Doctor Evil Air Quotes',
    words: 'austin powers bald man quotes fingers',
    url: new URL('../../assets/meme-templates/austin-powers-doctor-evil.jpg', import.meta.url).href
  },
  {
    id: 'austin-powers-laughing-villains',
    name: 'Laughing Villains',
    words: 'austin powers group laughing evil men in suits',
    url: new URL('../../assets/meme-templates/austin-powers-laughing-villains.jpg', import.meta.url).href
  },
  {
    id: 'bad-luck-brian',
    name: 'Bad Luck Brian',
    words: 'school photo braces unlucky kid plaid vest',
    online: 'Bad Luck Brian',
    url: new URL('../../assets/meme-templates/bad-luck-brian.jpg', import.meta.url).href
  },
  {
    id: 'batman-slapping-robin',
    name: 'Batman Slapping Robin',
    words: 'superhero slap comic shut up',
    url: new URL('../../assets/meme-templates/batman-slapping-robin.jpg', import.meta.url).href
  },
  {
    id: 'be-honest',
    name: 'Be Honest',
    words: 'beckham victoria door working class what car did your dad drive',
    boxes: [
      [0.02, 0.2, 0.96, 0.12],
      [0.02, 0.53, 0.96, 0.12],
      [0.02, 0.86, 0.96, 0.12]
    ],
    url: new URL('../../assets/meme-templates/be-honest.jpg', import.meta.url).href
  },
  {
    id: 'bell-curve',
    name: 'Bell Curve',
    words: 'iq graph genius idiot average midwit wojak hood',
    boxes: [
      [0.0, 0.28, 0.28, 0.16, 'k'],
      [0.3, 0.0, 0.45, 0.12, 'k'],
      [0.72, 0.28, 0.28, 0.14, 'k']
    ],
    online: 'Bell Curve',
    url: new URL('../../assets/meme-templates/bell-curve.jpg', import.meta.url).href
  },
  {
    id: 'ben-affleck-smoking',
    name: 'Ben Affleck Smoking',
    words: 'tired man cigarette exhausted stressed',
    url: new URL('../../assets/meme-templates/ben-affleck-smoking.jpg', import.meta.url).href
  },
  {
    id: 'bernie',
    name: 'Bernie Sanders Once Again Asking',
    words: 'old man winter coat politician begging request',
    online: 'Bernie Sanders Once Again Asking',
    url: new URL('../../assets/meme-templates/bernie.jpg', import.meta.url).href
  },
  {
    id: 'bill-murray-groundhog-day',
    name: 'Groundhog Day',
    words: 'bill murray reporter again repeat same day',
    url: new URL('../../assets/meme-templates/bill-murray-groundhog-day.jpg', import.meta.url).href
  },
  {
    id: 'captain-picard-facepalm',
    name: 'Picard Facepalm',
    words: 'star trek bald man hand on face disappointed embarrassed',
    url: new URL('../../assets/meme-templates/captain-picard-facepalm.jpg', import.meta.url).href
  },
  {
    id: 'car-drift',
    name: 'Left Exit 12 Off Ramp',
    words: 'car swerving highway exit sudden turn choice drift',
    boxes: [
      [0.24, 0.12, 0.18, 0.24],
      [0.43, 0.12, 0.18, 0.24],
      [0.28, 0.82, 0.46, 0.12]
    ],
    online: 'Left Exit 12 Off Ramp',
    url: new URL('../../assets/meme-templates/car-drift.jpg', import.meta.url).href
  },
  {
    id: 'change-my-mind',
    name: 'Change My Mind',
    words: 'steven crowder table sign debate man coffee',
    boxes: [[0.28, 0.6, 0.5, 0.2, 'k']],
    online: 'Change My Mind',
    url: new URL('../../assets/meme-templates/change-my-mind.jpg', import.meta.url).href
  },
  {
    id: 'disappointed-guy',
    name: 'Disappointed Guy',
    words: 'smiling then sad happy then disappointed two panel',
    boxes: [
      [0.02, 0.04, 0.44, 0.42, 'k'],
      [0.02, 0.54, 0.44, 0.42, 'k']
    ],
    online: 'Disappointed Black Guy',
    url: new URL('../../assets/meme-templates/disappointed-guy.jpg', import.meta.url).href
  },
  {
    id: 'disaster-girl',
    name: 'Disaster Girl',
    words: 'little girl smirking house on fire burning evil',
    online: 'Disaster Girl',
    url: new URL('../../assets/meme-templates/disaster-girl.jpg', import.meta.url).href
  },
  {
    id: 'distracted-boyfriend',
    name: 'Distracted Boyfriend',
    words: 'man looking back at another woman jealous girlfriend cheating',
    boxes: [
      [0.12, 0.58, 0.26, 0.18],
      [0.44, 0.42, 0.22, 0.18],
      [0.72, 0.58, 0.24, 0.18]
    ],
    online: 'Distracted Boyfriend',
    url: new URL('../../assets/meme-templates/distracted-boyfriend.jpg', import.meta.url).href
  },
  {
    id: 'drake-hotline-bling',
    name: 'Drake Hotline Bling',
    words: 'rapper no yes dislikes likes prefers orange jacket',
    boxes: [
      [0.52, 0.04, 0.46, 0.42, 'k'],
      [0.52, 0.54, 0.46, 0.42, 'k']
    ],
    online: 'Drake Hotline Bling',
    url: new URL('../../assets/meme-templates/drake-hotline-bling.jpg', import.meta.url).href
  },
  {
    id: 'drowning-kid-in-the-pool',
    name: 'Mother Ignoring Kid Drowning',
    words: 'pool skeleton underwater forgotten ignored favorite child',
    boxes: [
      [0.52, 0.04, 0.44, 0.12],
      [0.04, 0.4, 0.4, 0.1],
      [0.04, 0.56, 0.92, 0.1],
      [0.3, 0.88, 0.46, 0.1]
    ],
    online: 'Mother Ignoring Kid Drowning In A Pool',
    url: new URL('../../assets/meme-templates/drowning-kid-in-the-pool.jpg', import.meta.url).href
  },
  {
    id: 'epic-handshake',
    name: 'Epic Handshake',
    words: 'arms muscles agreement predator two groups agree on',
    boxes: [
      [0.3, 0.04, 0.42, 0.16],
      [0.02, 0.58, 0.34, 0.18],
      [0.64, 0.58, 0.34, 0.18]
    ],
    online: 'Epic Handshake',
    url: new URL('../../assets/meme-templates/epic-handshake.jpg', import.meta.url).href
  },
  {
    id: 'finding-neverland',
    name: 'Finding Neverland',
    words: 'johnny depp crying boy bench sad comfort',
    boxes: [
      [0.02, 0.21, 0.96, 0.1],
      [0.02, 0.54, 0.96, 0.1],
      [0.02, 0.87, 0.96, 0.1]
    ],
    url: new URL('../../assets/meme-templates/finding-neverland.jpg', import.meta.url).href
  },
  {
    id: 'gibson-jesus',
    name: 'Mel Gibson and Jesus',
    words: 'director explaining behind the scenes talking',
    url: new URL('../../assets/meme-templates/gibson-jesus.jpg', import.meta.url).href
  },
  {
    id: 'girls-gossiping',
    name: 'Girls Gossiping',
    words: 'whispering secret shocked girls ear',
    url: new URL('../../assets/meme-templates/girls-gossiping.jpg', import.meta.url).href
  },
  {
    id: 'godfather',
    name: 'The Godfather',
    words: 'mafia boss don corleone suit rose offer',
    url: new URL('../../assets/meme-templates/godfather.jpg', import.meta.url).href
  },
  {
    id: 'goose-chase',
    name: 'Goose Chase',
    words: 'angry goose running after person honk comic',
    boxes: [
      [0.16, 0.1, 0.4, 0.26, 'k'],
      [0.4, 0.54, 0.4, 0.16, 'k']
    ],
    url: new URL('../../assets/meme-templates/goose-chase.jpg', import.meta.url).href
  },
  {
    id: 'grant-gustin-over-grave',
    name: 'Grant Gustin Over Grave',
    words: 'man posing peace sign tombstone funeral cemetery',
    boxes: [
      [0.08, 0.18, 0.34, 0.26],
      [0.5, 0.74, 0.46, 0.2]
    ],
    online: 'Grant Gustin over grave',
    url: new URL('../../assets/meme-templates/grant-gustin-over-grave.jpg', import.meta.url).href
  },
  {
    id: 'greta-thunberg-how-dare-you',
    name: 'How Dare You',
    words: 'greta thunberg angry girl speech climate',
    url: new URL('../../assets/meme-templates/greta-thunberg-how-dare-you.jpg', import.meta.url).href
  },
  {
    id: 'grinning-girl',
    name: 'Grinning Girl',
    words: 'awkward smile cringe kid teeth nervous',
    url: new URL('../../assets/meme-templates/grinning-girl.jpg', import.meta.url).href
  },
  {
    id: 'group-therapy',
    name: 'Group Therapy',
    words: 'support group circle sad man confession meeting',
    url: new URL('../../assets/meme-templates/group-therapy.jpg', import.meta.url).href
  },
  {
    id: 'hack-the-planet',
    name: 'Hack the Planet',
    words: 'hackers movie yelling car window computer',
    url: new URL('../../assets/meme-templates/hack-the-planet.jpg', import.meta.url).href
  },
  {
    id: 'harakiri',
    name: 'Harakiri',
    words: 'samurai kneeling sword dishonor black and white',
    url: new URL('../../assets/meme-templates/harakiri.jpg', import.meta.url).href
  },
  {
    id: 'hide-the-pain-harold',
    name: 'Hide the Pain Harold',
    words: 'old man laptop coffee fake smile suffering',
    boxes: [
      [0.02, 0.36, 0.96, 0.13],
      [0.02, 0.86, 0.96, 0.13]
    ],
    online: 'Hide the Pain Harold',
    url: new URL('../../assets/meme-templates/hide-the-pain-harold.jpg', import.meta.url).href
  },
  {
    id: 'i-bet-hes-thinking-about-other-women',
    name: "I Bet He's Thinking About Other Women",
    words: 'couple in bed awake woman suspicious man thinking',
    boxes: [
      [0.02, 0.02, 0.48, 0.26],
      [0.44, 0.72, 0.54, 0.24]
    ],
    online: "I Bet He's Thinking About Other Women",
    url: new URL('../../assets/meme-templates/i-bet-hes-thinking-about-other-women.jpg', import.meta.url).href
  },
  {
    id: 'i-dont-always',
    name: "I Don't Always",
    words: 'most interesting man in the world beer beard but when i do',
    url: new URL('../../assets/meme-templates/i-dont-always.jpg', import.meta.url).href
  },
  {
    id: 'i-see-dead-people',
    name: 'I See Dead People',
    words: 'sixth sense scared boy bed crying',
    url: new URL('../../assets/meme-templates/i-see-dead-people.jpg', import.meta.url).href
  },
  {
    id: 'i-want-you-uncle-sam',
    name: 'I Want You',
    words: 'uncle sam pointing poster american recruitment',
    url: new URL('../../assets/meme-templates/i-want-you-uncle-sam.jpg', import.meta.url).href
  },
  {
    id: 'jack-sparrow-being-chased',
    name: 'Jack Sparrow Being Chased',
    words: 'pirate running away crowd beach',
    url: new URL('../../assets/meme-templates/jack-sparrow-being-chased.jpg', import.meta.url).href
  },
  {
    id: 'jason-momoa-henry-cavill',
    name: 'Momoa Sneaking Up on Cavill',
    words: 'surprise attack behind red carpet sneaking',
    boxes: [
      [0.02, 0.34, 0.38, 0.14],
      [0.42, 0.6, 0.54, 0.14]
    ],
    url: new URL('../../assets/meme-templates/jason-momoa-henry-cavill.jpg', import.meta.url).href
  },
  {
    id: 'john-wick-consequences',
    name: 'John Wick Consequences',
    words: 'keanu reeves gun shotgun action',
    url: new URL('../../assets/meme-templates/john-wick-consequences.jpg', import.meta.url).href
  },
  {
    id: 'jurassic-park-no-one-cares',
    name: 'See, Nobody Cares',
    words: 'jurassic park dodgson nedry hawaiian shirt',
    boxes: [
      [0.02, 0.36, 0.96, 0.13],
      [0.02, 0.86, 0.96, 0.13]
    ],
    url: new URL('../../assets/meme-templates/jurassic-park-no-one-cares.jpg', import.meta.url).href
  },
  {
    id: 'keep-calm-and-carry-on',
    name: 'Keep Calm and Carry On',
    words: 'red poster crown british',
    boxes: [[0.08, 0.34, 0.84, 0.58]],
    url: new URL('../../assets/meme-templates/keep-calm-and-carry-on.jpg', import.meta.url).href
  },
  {
    id: 'knight-with-arrow-in-helmet',
    name: 'Knight With Arrow in Helmet',
    words: 'armor medieval surprised defenseless hit',
    boxes: [
      [0.02, 0.36, 0.96, 0.13],
      [0.02, 0.86, 0.96, 0.13]
    ],
    url: new URL('../../assets/meme-templates/knight-with-arrow-in-helmet.jpg', import.meta.url).href
  },
  {
    id: 'laughing-leo',
    name: 'Laughing Leo',
    words: 'leonardo dicaprio django drink smug candie',
    online: 'Laughing Leo',
    url: new URL('../../assets/meme-templates/laughing-leo.jpg', import.meta.url).href
  },
  {
    id: 'leonardo-dicaprio-cheers',
    name: 'Leonardo DiCaprio Cheers',
    words: 'gatsby toast champagne congratulations fireworks',
    online: 'Leonardo Dicaprio Cheers',
    url: new URL('../../assets/meme-templates/leonardo-dicaprio-cheers.jpg', import.meta.url).href
  },
  {
    id: 'look-of-superiority',
    name: 'Look of Superiority',
    words: 'noble men wigs snob looking down fancy balcony',
    url: new URL('../../assets/meme-templates/look-of-superiority.jpg', import.meta.url).href
  },
  {
    id: 'matrix-morpheus',
    name: 'Matrix Morpheus',
    words: 'what if i told you sunglasses bald',
    url: new URL('../../assets/meme-templates/matrix-morpheus.jpg', import.meta.url).href
  },
  {
    id: 'milk-girls',
    name: 'Milk Girls',
    words: 'pouring milk force feeding bottle',
    boxes: [
      [0.02, 0.04, 0.46, 0.16],
      [0.5, 0.78, 0.48, 0.16]
    ],
    url: new URL('../../assets/meme-templates/milk-girls.jpg', import.meta.url).href
  },
  {
    id: 'monk-temptation',
    name: 'Monk Resisting Temptation',
    words: 'praying priest looking away painting',
    url: new URL('../../assets/meme-templates/monk-temptation.jpg', import.meta.url).href
  },
  {
    id: 'monkey_puppet',
    name: 'Monkey Puppet',
    words: 'awkward look away side eye nervous red puppet',
    boxes: [[0.02, 0.02, 0.96, 0.26, 'k']],
    online: 'Monkey Puppet',
    url: new URL('../../assets/meme-templates/monkey_puppet.jpg', import.meta.url).href
  },
  {
    id: 'mr-bean-waiting',
    name: 'Mr Bean Waiting',
    words: 'field standing bored forever waiting',
    boxes: [[0.02, 0.01, 0.96, 0.14]],
    url: new URL('../../assets/meme-templates/mr-bean-waiting.jpg', import.meta.url).href
  },
  {
    id: 'nerd-south-park',
    name: 'World of Warcraft Nerd',
    words: 'south park fat gamer keyboard computer',
    url: new URL('../../assets/meme-templates/nerd-south-park.jpg', import.meta.url).href
  },
  {
    id: 'nervous',
    name: 'Holding It In',
    words: 'vein popping forehead boy classroom straining',
    url: new URL('../../assets/meme-templates/nervous.jpg', import.meta.url).href
  },
  {
    id: 'obama-medal',
    name: 'Obama Giving Himself a Medal',
    words: 'award congratulating myself self praise',
    boxes: [
      [0.3, 0.66, 0.24, 0.16],
      [0.64, 0.44, 0.24, 0.16]
    ],
    url: new URL('../../assets/meme-templates/obama-medal.jpg', import.meta.url).href
  },
  {
    id: 'office-congrats',
    name: 'The Office Congratulations',
    words: 'michael scott handshake award small office',
    url: new URL('../../assets/meme-templates/office-congrats.jpg', import.meta.url).href
  },
  {
    id: 'one-does-not-simply',
    name: 'One Does Not Simply',
    words: 'boromir lord of the rings mordor hand',
    online: 'One Does Not Simply',
    url: new URL('../../assets/meme-templates/one-does-not-simply.jpg', import.meta.url).href
  },
  {
    id: 'peter-griffin-running-away',
    name: 'Peter Griffin Running Away',
    words: 'family guy plane chase escape runway',
    url: new URL('../../assets/meme-templates/peter-griffin-running-away.jpg', import.meta.url).href
  },
  {
    id: 'plague-hackers',
    name: 'The Plague',
    words: 'hackers movie neon servers villain computer',
    url: new URL('../../assets/meme-templates/plague-hackers.jpg', import.meta.url).href
  },
  {
    id: 'sad-guy-happy-guy-bus',
    name: 'Two Guys on a Bus',
    words: 'sad side happy side window view optimist pessimist',
    boxes: [
      [0.02, 0.58, 0.4, 0.16],
      [0.56, 0.36, 0.4, 0.14]
    ],
    online: 'Two guys on a bus',
    url: new URL('../../assets/meme-templates/sad-guy-happy-guy-bus.jpg', import.meta.url).href
  },
  {
    id: 'sad-pablo-escobar',
    name: 'Sad Pablo Escobar',
    words: 'narcos lonely waiting swing alone empty',
    boxes: [
      [0.02, 0.38, 0.96, 0.12],
      [0.02, 0.86, 0.46, 0.12],
      [0.52, 0.86, 0.46, 0.12]
    ],
    online: 'Sad Pablo Escobar',
    url: new URL('../../assets/meme-templates/sad-pablo-escobar.jpg', import.meta.url).href
  },
  {
    id: 'say-that-again-i-dare-you',
    name: 'Say That Again',
    words: 'pulp fiction samuel jackson gun pointing dare',
    url: new URL('../../assets/meme-templates/say-that-again-i-dare-you.jpg', import.meta.url).href
  },
  {
    id: 'scooby-doo-mask-reveal',
    name: 'Scooby Doo Mask Reveal',
    words: "unmasking villain ghost fred let's see who this really is",
    boxes: [
      [0.02, 0.3, 0.48, 0.14],
      [0.52, 0.36, 0.46, 0.12],
      [0.02, 0.86, 0.48, 0.12]
    ],
    online: 'Scooby doo mask reveal',
    url: new URL('../../assets/meme-templates/scooby-doo-mask-reveal.jpg', import.meta.url).href
  },
  {
    id: 'shame',
    name: 'Shame',
    words: 'game of thrones nun bell',
    url: new URL('../../assets/meme-templates/shame.jpg', import.meta.url).href
  },
  {
    id: 'shirley-temple-laugh',
    name: 'Shirley Temple Laugh',
    words: 'girl giggling covering mouth black and white',
    url: new URL('../../assets/meme-templates/shirley-temple-laugh.png', import.meta.url).href
  },
  {
    id: 'shut-up-and-take-my-money',
    name: 'Shut Up and Take My Money',
    words: 'fry futurama cash buying want',
    url: new URL('../../assets/meme-templates/shut-up-and-take-my-money.jpg', import.meta.url).href
  },
  {
    id: 'sparta-leonidas',
    name: 'This Is Sparta',
    words: '300 spartan king yelling battle',
    url: new URL('../../assets/meme-templates/sparta-leonidas.jpg', import.meta.url).href
  },
  {
    id: 'spiderman-pointing-at-spiderman',
    name: 'Spider-Man Pointing at Spider-Man',
    words: 'same identical twins double accusing',
    boxes: [
      [0.1, 0.04, 0.38, 0.16],
      [0.54, 0.04, 0.38, 0.16]
    ],
    online: 'spiderman pointing at spiderman',
    url: new URL('../../assets/meme-templates/spiderman-pointing-at-spiderman.jpg', import.meta.url).href
  },
  {
    id: 'star-wars-yoda',
    name: 'Yoda',
    words: 'star wars wise green jedi master',
    online: 'Star Wars Yoda',
    url: new URL('../../assets/meme-templates/star-wars-yoda.jpg', import.meta.url).href
  },
  {
    id: 'success-kid',
    name: 'Success Kid',
    words: 'baby fist beach win victory',
    url: new URL('../../assets/meme-templates/success-kid.jpg', import.meta.url).href
  },
  {
    id: 'sweating-bullets',
    name: 'Sweating Bullets',
    words: 'key and peele jordan peele nervous sweat anxious',
    url: new URL('../../assets/meme-templates/sweating-bullets.jpg', import.meta.url).href
  },
  {
    id: 'tabasco-eye-drops',
    name: 'Tabasco Eye Drops',
    words: 'hot sauce in eye pain burning',
    url: new URL('../../assets/meme-templates/tabasco-eye-drops.jpg', import.meta.url).href
  },
  {
    id: 'tell-me-the-truth-I-am-ready-to-hear-it',
    name: 'Tell Me the Truth',
    words: 'spider-man mary jane crying ready to hear it',
    boxes: [
      [0.02, 0.55, 0.96, 0.11],
      [0.02, 0.88, 0.96, 0.11]
    ],
    url: new URL('../../assets/meme-templates/tell-me-the-truth-I-am-ready-to-hear-it.png', import.meta.url).href
  },
  {
    id: 'terminator-hasta-la-vista-baby',
    name: 'Hasta La Vista, Baby',
    words: 'terminator arnold robot sunglasses',
    url: new URL('../../assets/meme-templates/terminator-hasta-la-vista-baby.jpg', import.meta.url).href
  },
  {
    id: 'the-rock-driving',
    name: 'The Rock Driving',
    words: 'dwayne johnson car girl back seat shocked',
    boxes: [
      [0.56, 0.05, 0.41, 0.15, 'k'],
      [0.58, 0.38, 0.39, 0.15, 'k']
    ],
    url: new URL('../../assets/meme-templates/the-rock-driving.jpg', import.meta.url).href
  },
  {
    id: 'theyre-the-same-picture',
    name: "They're the Same Picture",
    words: 'pam office corporate find the difference',
    boxes: [
      [0.08, 0.05, 0.34, 0.24, 'k'],
      [0.56, 0.05, 0.38, 0.24, 'k']
    ],
    online: "They're The Same Picture",
    url: new URL('../../assets/meme-templates/theyre-the-same-picture.jpg', import.meta.url).href
  },
  {
    id: 'think-about-it',
    name: 'Roll Safe Think About It',
    words: 'man tapping head smart idea clever',
    online: 'Roll Safe Think About It',
    url: new URL('../../assets/meme-templates/think-about-it.jpg', import.meta.url).href
  },
  {
    id: 'this-is-fine',
    name: 'This Is Fine',
    words: 'dog room fire burning calm coffee denial',
    online: 'This Is Fine',
    url: new URL('../../assets/meme-templates/this-is-fine.jpg', import.meta.url).href
  },
  {
    id: 'three-dragons',
    name: 'Three-Headed Dragon',
    words: 'two fierce one silly derp ghidorah',
    boxes: [
      [0.04, 0.66, 0.28, 0.14],
      [0.37, 0.66, 0.28, 0.14],
      [0.69, 0.66, 0.28, 0.14]
    ],
    online: 'Three-headed Dragon',
    url: new URL('../../assets/meme-templates/three-dragons.jpg', import.meta.url).href
  },
  {
    id: 'toilet_guy',
    name: 'Urinal Guy',
    words: 'bathroom men standing next to personal space',
    url: new URL('../../assets/meme-templates/toilet_guy.jpg', import.meta.url).href
  },
  {
    id: 'trump-interview',
    name: 'Trump Interview',
    words: 'papers jonathan swan confused reading chart',
    boxes: [[0.02, 0.54, 0.46, 0.3, 'k']],
    url: new URL('../../assets/meme-templates/trump-interview.jpg', import.meta.url).href
  },
  {
    id: 'two-buttons',
    name: 'Two Buttons',
    words: 'hard choice sweating red button decision comic',
    boxes: [
      [0.14, 0.08, 0.28, 0.12, 'k'],
      [0.46, 0.05, 0.28, 0.12, 'k'],
      [0.08, 0.86, 0.84, 0.11]
    ],
    online: 'Two Buttons',
    url: new URL('../../assets/meme-templates/two-buttons.jpg', import.meta.url).href
  },
  {
    id: 'undertaker',
    name: 'Undertaker Behind AJ Styles',
    words: 'wrestler standing behind unaware danger lurking',
    boxes: [
      [0.14, 0.72, 0.34, 0.18],
      [0.5, 0.06, 0.4, 0.18]
    ],
    online: 'AJ Styles & Undertaker',
    url: new URL('../../assets/meme-templates/undertaker.jpg', import.meta.url).href
  },
  {
    id: 'uno-draw-25-cards',
    name: 'UNO Draw 25 Cards',
    words: 'card game refuse or draw man holding cards',
    boxes: [
      [0.12, 0.26, 0.3, 0.26, 'k'],
      [0.54, 0.04, 0.42, 0.16]
    ],
    online: 'UNO Draw 25 Cards',
    url: new URL('../../assets/meme-templates/uno-draw-25-cards.jpg', import.meta.url).href
  },
  {
    id: 'unsheathing-sword',
    name: 'Unsheathing Sword',
    words: 'katana drawing blade hands ready to fight',
    boxes: [
      [0.02, 0.46, 0.96, 0.14],
      [0.02, 0.85, 0.96, 0.13]
    ],
    url: new URL('../../assets/meme-templates/unsheathing-sword.jpg', import.meta.url).href
  },
  {
    id: 'waiting-skeleton',
    name: 'Waiting Skeleton',
    words: 'bones bench dead waiting forever',
    online: 'Waiting Skeleton',
    url: new URL('../../assets/meme-templates/waiting-skeleton.jpg', import.meta.url).href
  },
  {
    id: 'water-tank-leaking-fix',
    name: 'Flex Tape',
    words: 'leak water phil swift quick fix patch',
    boxes: [
      [0.04, 0.24, 0.4, 0.14],
      [0.58, 0.14, 0.36, 0.16],
      [0.5, 0.74, 0.4, 0.14]
    ],
    online: 'Flex Tape',
    url: new URL('../../assets/meme-templates/water-tank-leaking-fix.png', import.meta.url).href
  },
  {
    id: 'whisper-and-goosebumps',
    name: 'Whisper and Goosebumps',
    words: 'ear whispering skin chills romantic',
    boxes: [
      [0.04, 0.34, 0.92, 0.14],
      [0.04, 0.84, 0.92, 0.14]
    ],
    online: 'Whisper and Goosebumps',
    url: new URL('../../assets/meme-templates/whisper-and-goosebumps.jpg', import.meta.url).href
  },
  {
    id: 'x-x-everywhere',
    name: 'X, X Everywhere',
    words: 'toy story woody buzz lightyear pointing',
    online: 'X, X Everywhere',
    url: new URL('../../assets/meme-templates/x-x-everywhere.jpg', import.meta.url).href
  },
  {
    id: 'xkcd-dependency',
    name: 'All Modern Infrastructure',
    words: 'xkcd tower blocks dependency fragile open source',
    boxes: [[0.66, 0.58, 0.32, 0.2, 'k']],
    url: new URL('../../assets/meme-templates/xkcd-dependency.jpg', import.meta.url).href
  },
  {
    id: 'you-guys-are-getting-paid',
    name: 'You Guys Are Getting Paid?',
    words: "we're the millers confused boy surprised",
    online: 'You Guys are Getting Paid',
    url: new URL('../../assets/meme-templates/you-guys-are-getting-paid.png', import.meta.url).href
  },
  {
    id: 'zero-days-since-last',
    name: '0 Days Since',
    words: 'futurama fry sign counter accident',
    boxes: [[0.34, 0.26, 0.36, 0.3, 'k']],
    url: new URL('../../assets/meme-templates/zero-days-since-last.jpg', import.meta.url).href
  },
  {
    id: 'will-appreciate-this',
    name: 'Will Appreciate This',
    words: 'gta 6 lucia notification phone new 2026',
    boxes: [[0.14, 0.43, 0.14, 0.14]],
    isNew: 7,
    url: new URL('../../assets/meme-templates/will-appreciate-this.jpg', import.meta.url).href
  },
  {
    id: 'doctor-doom-arrives',
    name: 'Doctor Doom Arrives',
    words: 'avengers doomsday marvel villain mask powerful aura new 2026',
    isNew: 1,
    url: new URL('../../assets/meme-templates/doctor-doom-arrives.jpg', import.meta.url).href
  },
  {
    id: 'gta-5-vs-gta-6',
    name: 'GTA V vs GTA VI',
    words: 'grand theft auto comparison before after then now new 2026',
    boxes: [
      [0.44, 0.04, 0.54, 0.42, 'k'],
      [0.44, 0.54, 0.54, 0.42, 'k']
    ],
    isNew: 2,
    url: new URL('../../assets/meme-templates/gta-5-vs-gta-6.jpg', import.meta.url).href
  },
  {
    id: 'doctor-doom-stare',
    name: 'Doctor Doom Stare',
    words: 'avengers doomsday marvel close up mask angry eyes new 2026',
    isNew: 8,
    url: new URL('../../assets/meme-templates/doctor-doom-stare.jpg', import.meta.url).href
  },
  {
    id: 'to-me-my-x-men',
    name: 'To Me, My X-Men',
    words: 'cyclops marvel visor doomsday call for help new 2026',
    isNew: 5,
    url: new URL('../../assets/meme-templates/to-me-my-x-men.jpg', import.meta.url).href
  },
  {
    id: 'sitting-by-the-blackboard',
    name: 'Sitting by the Blackboard',
    words: 'tired man on floor classroom defeated chess burned out new 2026',
    isNew: 9,
    url: new URL('../../assets/meme-templates/sitting-by-the-blackboard.jpg', import.meta.url).href
  },
  {
    id: 'things-to-say',
    name: 'Things To Say',
    words: 'house doctor staring list dark new 2026',
    boxes: [[0.04, 0.34, 0.54, 0.5]],
    isNew: 3,
    url: new URL('../../assets/meme-templates/things-to-say.jpg', import.meta.url).href
  },
  {
    id: 'paws-at-you',
    name: 'Paws at You',
    words: 'snow leopard cat paw cute stop new 2026',
    isNew: 4,
    url: new URL('../../assets/meme-templates/paws-at-you.jpg', import.meta.url).href
  },
  {
    id: 'annoyed-baboon',
    name: 'Annoyed Baboon',
    words: 'monkey side look disgusted face new 2026',
    isNew: 6,
    url: new URL('../../assets/meme-templates/annoyed-baboon.jpg', import.meta.url).href
  }
];

// Search words and text positions for the online formats we know about, by Imgflip name.
export const ONLINE_HINTS: Record<string, Pick<Template, 'words' | 'boxes'>> = {
  "Gru's Plan": {
    words: 'despicable me presentation board four panel backfires',
    boxes: [
      [0.29, 0.14, 0.18, 0.32, 'k'],
      [0.79, 0.14, 0.18, 0.32, 'k'],
      [0.29, 0.62, 0.18, 0.32, 'k'],
      [0.79, 0.62, 0.18, 0.32, 'k']
    ]
  },
  'Bernie I Am Once Again Asking For Your Support': {
    words: 'old man winter coat politician begging',
    boxes: [
      [0.04, 0.88, 0.92, 0.11],
      [0.04, 0.02, 0.92, 0.14]
    ]
  },
  'Batman Slapping Robin': {
    words: 'superhero slap comic shut up speech bubble',
    boxes: [
      [0.05, 0.02, 0.42, 0.2, 'k'],
      [0.55, 0.02, 0.4, 0.18, 'k']
    ]
  },
  'Running Away Balloon': {
    words: 'chasing yellow balloon pink blob holding back',
    boxes: [
      [0.58, 0.12, 0.34, 0.14, 'k'],
      [0.14, 0.34, 0.34, 0.1],
      [0.6, 0.64, 0.3, 0.12, 'k'],
      [0.42, 0.82, 0.3, 0.09],
      [0.04, 0.74, 0.24, 0.09]
    ]
  },
  'Woman Yelling At Cat': {
    words: 'angry blonde woman pointing white cat dinner table salad',
    boxes: [
      [0.02, 0.04, 0.46, 0.24],
      [0.52, 0.04, 0.46, 0.24]
    ]
  },
  'Marked Safe From': { words: 'facebook safety check flag', boxes: [[0.12, 0.58, 0.76, 0.14, 'k']] },
  'Trade Offer': {
    words: 'i receive you receive tiktok man suit deal',
    boxes: [
      [0.04, 0.24, 0.42, 0.18],
      [0.54, 0.24, 0.42, 0.18],
      [0.04, 0.84, 0.92, 0.13]
    ]
  },
  "Y'all Got Any More Of That": { words: 'dave chappelle tyrone scratching neck addict begging' },
  'Mocking Spongebob': { words: 'sarcastic chicken alternating caps making fun' },
  'Absolute Cinema': { words: 'martin scorsese hands raised black and white masterpiece' },
  '0 days without (Lenny, Simpsons)': {
    words: 'counter sign accident simpsons',
    boxes: [[0.44, 0.23, 0.52, 0.17, 'k']]
  },
  'Is This A Pigeon': {
    words: 'anime man butterfly confused mistake',
    boxes: [
      [0.04, 0.56, 0.44, 0.14],
      [0.58, 0.04, 0.38, 0.14],
      [0.08, 0.84, 0.84, 0.14]
    ]
  },
  'Bike Fall': {
    words: 'stick in wheel self sabotage own fault comic',
    boxes: [
      [0.04, 0.02, 0.6, 0.12, 'k'],
      [0.04, 0.36, 0.6, 0.12, 'k'],
      [0.04, 0.7, 0.6, 0.12, 'k']
    ]
  },
  'Ancient Aliens': { words: 'history channel guy hair giorgio' },
  'Squidward window': { words: 'looking out blinds jealous lonely spongebob patrick outside' },
  "This Is Where I'd Put My Trophy If I Had One": { words: 'fairly oddparents dad empty case' },
  'Oprah You Get A': { words: 'car giveaway everybody shouting audience' },
  'Tuxedo Winnie The Pooh': {
    words: 'fancy sophisticated version bear',
    boxes: [
      [0.46, 0.04, 0.52, 0.42, 'k'],
      [0.46, 0.54, 0.52, 0.42, 'k']
    ]
  },
  'Buff Doge vs. Cheems': {
    words: 'strong dog weak dog then now past present',
    boxes: [
      [0.04, 0.02, 0.44, 0.12, 'k'],
      [0.54, 0.02, 0.42, 0.12, 'k'],
      [0.04, 0.78, 0.44, 0.2, 'k'],
      [0.54, 0.78, 0.42, 0.2, 'k']
    ]
  },
  'Expanding Brain': {
    words: 'galaxy brain levels of smart enlightenment',
    boxes: [
      [0.02, 0.03, 0.44, 0.2, 'k'],
      [0.02, 0.28, 0.44, 0.2, 'k'],
      [0.02, 0.53, 0.44, 0.2, 'k'],
      [0.02, 0.78, 0.44, 0.2, 'k']
    ]
  },
  'Megamind peeking': { words: 'blue alien staring no close up' },
  "They don't know": {
    words: 'party corner wojak alone hat',
    boxes: [
      [0.04, 0.03, 0.4, 0.14, 'k'],
      [0.46, 0.03, 0.5, 0.14, 'k']
    ]
  },
  'Pawn Stars Best I Can Do': { words: 'rick harrison offer money negotiating' },
  'George Bush 9/11': { words: 'whisper ear president news shocked' },
  'Soldier protecting sleeping child': {
    words: 'knives shield bed sacrifice',
    boxes: [
      [0.2, 0.06, 0.52, 0.16],
      [0.4, 0.4, 0.4, 0.14],
      [0.56, 0.78, 0.38, 0.14]
    ]
  },
  'Charlie Conspiracy (Always Sunny in Philidelphia)': { words: 'crazy board red string wall explaining' },
  'Friendship ended': { words: 'new best friend mudasir salman' },
  'Clown Applying Makeup': {
    words: 'becoming a clown stages fool',
    boxes: [
      [0.03, 0.03, 0.56, 0.2, 'k'],
      [0.03, 0.28, 0.56, 0.2, 'k'],
      [0.03, 0.53, 0.56, 0.2, 'k'],
      [0.03, 0.78, 0.56, 0.2, 'k']
    ]
  },
  'Spider Man Triple': {
    words: 'three spidermen pointing same identical',
    boxes: [
      [0.04, 0.4, 0.28, 0.14],
      [0.38, 0.06, 0.26, 0.14],
      [0.68, 0.46, 0.28, 0.14]
    ]
  },
  'Evil Kermit': { words: 'hood dark side inner voice temptation frog' },
  'Imagination Spongebob': { words: 'rainbow hands' },
  'where monkey': { words: 'orangutans table staring' },
  'Types of Headaches meme': { words: 'migraine hypertension stress medical', boxes: [[0.58, 0.58, 0.38, 0.1, 'k']] },
  'All My Homies Hate': { words: 'group men street f that' },
  'A train hitting a school bus': {
    words: 'crash sudden destroyed',
    boxes: [
      [0.1, 0.14, 0.7, 0.14],
      [0.2, 0.72, 0.7, 0.14]
    ]
  },
  'Boardroom Meeting Suggestion': {
    words: 'thrown out window boss ideas office comic',
    boxes: [
      [0.18, 0.03, 0.6, 0.1, 'k'],
      [0.04, 0.42, 0.22, 0.09, 'k'],
      [0.34, 0.42, 0.2, 0.09, 'k'],
      [0.62, 0.43, 0.24, 0.09, 'k']
    ]
  },
  'Anime Girl Hiding from Terminator': {
    words: 'scared robot desk hiding',
    boxes: [
      [0.02, 0.04, 0.4, 0.18],
      [0.5, 0.74, 0.46, 0.18]
    ]
  },
  'Sleeping Shaq': {
    words: 'i sleep real shit eyes glowing awake',
    boxes: [
      [0.02, 0.04, 0.46, 0.42, 'k'],
      [0.02, 0.54, 0.46, 0.42, 'k']
    ]
  },
  'Inhaling Seagull': {
    words: 'bird screaming louder breath',
    boxes: [
      [0.02, 0.18, 0.96, 0.06],
      [0.02, 0.43, 0.96, 0.06],
      [0.02, 0.68, 0.96, 0.06],
      [0.02, 0.92, 0.96, 0.06]
    ]
  },
  'Grim Reaper Knocking Door': {
    words: 'death doors next hallway blood',
    boxes: [
      [0.5, 0.42, 0.32, 0.18],
      [0.74, 0.06, 0.22, 0.18, 'k'],
      [0.04, 0.06, 0.28, 0.18]
    ]
  },
  'Panik Kalm Panik': {
    words: 'head stonks calm panic',
    boxes: [
      [0.02, 0.04, 0.44, 0.25, 'k'],
      [0.02, 0.37, 0.44, 0.25, 'k'],
      [0.02, 0.7, 0.44, 0.25, 'k']
    ]
  },
  'Grandma Finds The Internet': { words: 'old lady glasses computer surprised' },
  "You know, I'm something of a scientist myself": { words: 'willem dafoe norman osborn spider-man' },
  'Surprised Pikachu': { words: 'pokemon shocked open mouth yellow', boxes: [[0.03, 0.02, 0.94, 0.28, 'k']] },
  'Domino Effect': {
    words: 'small cause big consequence dominoes man',
    boxes: [
      [0.62, 0.48, 0.34, 0.16],
      [0.22, 0.08, 0.34, 0.16]
    ]
  },
  'Megamind no bitches': { words: 'blue alien staring close up question' },
  'Futurama Fry': { words: 'not sure if suspicious squint' },
  'say the line bart! simpsons': {
    words: 'classroom cheering sad catchphrase',
    boxes: [
      [0.02, 0.24, 0.96, 0.09],
      [0.02, 0.56, 0.96, 0.09],
      [0.02, 0.9, 0.96, 0.09]
    ]
  },
  'Blank Nut Button': {
    words: 'hand slap blue press fast',
    boxes: [
      [0.1, 0.58, 0.38, 0.18],
      [0.52, 0.08, 0.44, 0.18]
    ]
  },
  'Who Killed Hannibal': {
    words: 'eric andre shooting why would they do this',
    boxes: [
      [0.02, 0.34, 0.4, 0.12],
      [0.5, 0.08, 0.38, 0.12],
      [0.08, 0.84, 0.84, 0.12]
    ]
  },
  'Gus Fring we are not the same': {
    words: 'breaking bad suit giancarlo',
    boxes: [
      [0.04, 0.58, 0.92, 0.12],
      [0.04, 0.72, 0.92, 0.12],
      [0.04, 0.86, 0.92, 0.12]
    ]
  },
  "whe i'm in a competition and my opponent is": {
    words: 'squidward goofy spongebob',
    boxes: [[0.08, 0.13, 0.84, 0.11, 'k']]
  },
  "I'm The Captain Now": { words: 'captain phillips look at me pirate boat' },
  'Two Paths': {
    words: 'fork in road castle light dark choice boy',
    boxes: [
      [0.04, 0.04, 0.4, 0.14],
      [0.56, 0.04, 0.4, 0.14],
      [0.3, 0.84, 0.4, 0.12]
    ]
  },
  'Bugs bunny communist': { words: 'our soviet flag sharing' },
  "But That's None Of My Business": { words: 'kermit frog drinking tea sipping' },
  'The Scroll Of Truth': { words: 'comic nyehh throws away finding', boxes: [[0.14, 0.58, 0.3, 0.3, 'k']] },
  'Look At Me': { words: 'captain phillips pirate' },
  'Yo Dawg Heard You': { words: 'xzibit pimp my ride laughing' },
  'Here it comes': { words: 'tornado man screaming behind disaster' }
};

// Near-identical copies of formats already in the library.
export const ONLINE_SKIP = ['Drake Blank', 'is this butterfly', 'No - Yes', 'Look At Me'];
