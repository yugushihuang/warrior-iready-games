export interface MorphemeCousin {
  word: string;
  gloss: string;
}

export interface MorphemeEntry {
  kidExplain: string;
  cousins: MorphemeCousin[];
}

const PREFIX_GUIDE: Record<string, MorphemeEntry> = {
  un: {
    kidExplain: 'When you snap "un-" onto the front, it flips the word to "NOT" or undoes it!',
    cousins: [
      { word: 'unhappy', gloss: 'not happy' },
      { word: 'unzip', gloss: 'open a zipper back up' },
      { word: 'unkind', gloss: 'not kind' },
    ],
  },
  re: {
    kidExplain: '"re-" at the front means "AGAIN" or "BACK"—like hitting replay on your favorite video!',
    cousins: [
      { word: 'replay', gloss: 'play again' },
      { word: 'rebuild', gloss: 'build again' },
      { word: 'return', gloss: 'come back' },
    ],
  },
  dis: {
    kidExplain: '"dis-" at the front means "NOT" or "the opposite of"—it pushes the word the other way!',
    cousins: [
      { word: 'disagree', gloss: 'not agree' },
      { word: 'disappear', gloss: 'stop being seen' },
      { word: 'dislike', gloss: 'not like' },
    ],
  },
  pre: {
    kidExplain: '"pre-" at the front always means "BEFORE"—something that happens ahead of time!',
    cousins: [
      { word: 'preschool', gloss: 'school before kindergarten' },
      { word: 'preview', gloss: 'a sneak peek before' },
      { word: 'preheat', gloss: 'heat the oven before baking' },
    ],
  },
  mis: {
    kidExplain: '"mis-" at the front means "WRONG" or "by mistake"—oops!',
    cousins: [
      { word: 'misspell', gloss: 'spell wrong' },
      { word: 'misplace', gloss: 'put in the wrong spot' },
      { word: 'misbehave', gloss: 'behave badly' },
    ],
  },
  in: {
    kidExplain: '"in-" can mean "NOT" (like invisible) or "INSIDE"—check the word heart to see which fits!',
    cousins: [
      { word: 'invisible', gloss: 'not able to be seen' },
      { word: 'incorrect', gloss: 'not correct' },
      { word: 'indoor', gloss: 'inside the door' },
    ],
  },
  im: {
    kidExplain: '"im-" at the front means "NOT"—it loves sitting in front of words that start with m or p!',
    cousins: [
      { word: 'impossible', gloss: 'not possible' },
      { word: 'impolite', gloss: 'not polite' },
      { word: 'impatient', gloss: 'not patient' },
    ],
  },
  il: {
    kidExplain: '"il-" at the front means "NOT"—it teams up with words that start with the letter L!',
    cousins: [
      { word: 'illegal', gloss: 'not allowed by law' },
      { word: 'illogical', gloss: 'not making sense' },
    ],
  },
  ir: {
    kidExplain: '"ir-" at the front means "NOT"—it teams up with words that start with the letter R!',
    cousins: [
      { word: 'irregular', gloss: 'not regular' },
      { word: 'irresponsible', gloss: 'not responsible' },
    ],
  },
  non: {
    kidExplain: '"non-" at the front simply means "NO" or "NOT"!',
    cousins: [
      { word: 'nonstop', gloss: 'without stopping' },
      { word: 'nonfiction', gloss: 'real, not made-up' },
      { word: 'nonsense', gloss: 'silly, no sense' },
    ],
  },
  sub: {
    kidExplain: '"sub-" at the front means "UNDER" or "BELOW"—like diving down beneath the waves!',
    cousins: [
      { word: 'submarine', gloss: 'a boat under the sea' },
      { word: 'subway', gloss: 'a train under the street' },
    ],
  },
  super: {
    kidExplain: '"super-" at the front means "ABOVE", "EXTRA BIG", or "BEYOND NORMAL"!',
    cousins: [
      { word: 'superhero', gloss: 'a hero with extra powers' },
      { word: 'superstar', gloss: 'a super bright star' },
    ],
  },
  tele: {
    kidExplain: '"tele-" at the front means "FAR AWAY"—reaching all the way across the sky or town!',
    cousins: [
      { word: 'telephone', gloss: 'hear a voice from far away' },
      { word: 'television', gloss: 'see pictures from far away' },
      { word: 'telescope', gloss: 'look at faraway stars' },
    ],
  },
  micro: {
    kidExplain: '"micro-" at the front means "SUPER TINY"—so small you need special lenses to see it!',
    cousins: [
      { word: 'microscope', gloss: 'look at tiny things' },
      { word: 'microwave', gloss: 'uses tiny heat waves' },
    ],
  },
  auto: {
    kidExplain: '"auto-" at the front means "BY ITSELF" or "SELF"!',
    cousins: [
      { word: 'autograph', gloss: 'writing your own name' },
      { word: 'automatic', gloss: 'works all by itself' },
    ],
  },
  bi: {
    kidExplain: '"bi-" at the front means "TWO"!',
    cousins: [
      { word: 'bicycle', gloss: 'two wheels' },
      { word: 'binoculars', gloss: 'two lenses for your eyes' },
    ],
  },
  tri: {
    kidExplain: '"tri-" at the front means "THREE"!',
    cousins: [
      { word: 'triangle', gloss: 'three corners and sides' },
      { word: 'tricycle', gloss: 'three wheels' },
      { word: 'triceratops', gloss: 'dinosaur with three horns' },
    ],
  },
  uni: {
    kidExplain: '"uni-" at the front means "ONE"—all together as a single one!',
    cousins: [
      { word: 'unicorn', gloss: 'magical horse with one horn' },
      { word: 'unicycle', gloss: 'bike with one wheel' },
      { word: 'uniform', gloss: 'everyone dressed as one team' },
    ],
  },
  multi: {
    kidExplain: '"multi-" at the front means "MANY" or "LOTS OF"!',
    cousins: [
      { word: 'multicolor', gloss: 'many colors' },
      { word: 'multiply', gloss: 'make many more' },
    ],
  },
  inter: {
    kidExplain: '"inter-" at the front means "BETWEEN" or "AMONG"—connecting two things together!',
    cousins: [
      { word: 'international', gloss: 'between countries' },
      { word: 'interact', gloss: 'act and talk with each other' },
    ],
  },
  trans: {
    kidExplain: '"trans-" at the front means "ACROSS" or "THROUGH"—moving from one side to the other!',
    cousins: [
      { word: 'transport', gloss: 'carry across to a new place' },
      { word: 'transparent', gloss: 'see straight through' },
    ],
  },
  anti: {
    kidExplain: '"anti-" at the front means "AGAINST" or "FIGHTING BACK"!',
    cousins: [
      { word: 'antifreeze', gloss: 'stops freezing' },
      { word: 'antiseptic', gloss: 'fights germs' },
    ],
  },
  over: {
    kidExplain: '"over-" at the front means "TOO MUCH" or "ABOVE"!',
    cousins: [
      { word: 'overflow', gloss: 'spill over the top' },
      { word: 'oversleep', gloss: 'sleep too long' },
    ],
  },
  under: {
    kidExplain: '"under-" at the front means "BELOW" or "NOT ENOUGH"!',
    cousins: [
      { word: 'underwater', gloss: 'below the water' },
      { word: 'underground', gloss: 'below the ground' },
    ],
  },
  fore: {
    kidExplain: '"fore-" at the front means "BEFORE" or "IN FRONT OF"!',
    cousins: [
      { word: 'forehead', gloss: 'front of your head' },
      { word: 'forecast', gloss: 'tell the weather before it comes' },
    ],
  },
  co: {
    kidExplain: '"co-" at the front means "TOGETHER" or "WITH"—teamwork!',
    cousins: [
      { word: 'cooperate', gloss: 'work together' },
      { word: 'copilot', gloss: 'flies the plane together' },
    ],
  },
  con: {
    kidExplain: '"con-" (or "com-") at the front means "TOGETHER" or "WITH"!',
    cousins: [
      { word: 'connect', gloss: 'join together' },
      { word: 'construct', gloss: 'build together' },
    ],
  },
  com: {
    kidExplain: '"com-" at the front means "TOGETHER" or "WITH"!',
    cousins: [
      { word: 'combine', gloss: 'put together' },
      { word: 'companion', gloss: 'a friend who walks with you' },
    ],
  },
  de: {
    kidExplain: '"de-" at the front means "DOWN", "AWAY", or "UNDO"!',
    cousins: [
      { word: 'defrost', gloss: 'take the frost away' },
      { word: 'descend', gloss: 'go down' },
    ],
  },
  ex: {
    kidExplain: '"ex-" at the front means "OUT" or "OUTSIDE"—like heading through an exit door!',
    cousins: [
      { word: 'exit', gloss: 'way out' },
      { word: 'explore', gloss: 'go out to discover' },
      { word: 'exhale', gloss: 'breathe air out' },
    ],
  },
  pro: {
    kidExplain: '"pro-" at the front means "FORWARD" or "FOR"!',
    cousins: [
      { word: 'progress', gloss: 'step forward' },
      { word: 'protect', gloss: 'shield and stand up for' },
    ],
  },
  ab: {
    kidExplain: '"ab-" at the front means "AWAY FROM"!',
    cousins: [
      { word: 'absent', gloss: 'away from class' },
      { word: 'abandon', gloss: 'walk away and leave behind' },
    ],
  },
  ad: {
    kidExplain: '"ad-" at the front means "TOWARD" or "NEXT TO"!',
    cousins: [
      { word: 'advance', gloss: 'move forward toward' },
      { word: 'adjacent', gloss: 'sitting right next to' },
    ],
  },
  bene: {
    kidExplain: '"bene-" means "GOOD" or "KIND"—think of a warm heart doing good things!',
    cousins: [
      { word: 'benefit', gloss: 'something good that helps you' },
      { word: 'benevolent', gloss: 'kind and generous' },
    ],
  },
  mal: {
    kidExplain: '"mal-" means "BAD" or "BROKEN"!',
    cousins: [
      { word: 'malfunction', gloss: 'works badly / breaks' },
      { word: 'malice', gloss: 'mean, bad feelings' },
    ],
  },
  en: {
    kidExplain: '"en-" at the front means "TO PUT INTO" or "TO MAKE"!',
    cousins: [
      { word: 'encourage', gloss: 'fill someone with courage' },
      { word: 'enlarge', gloss: 'make larger' },
    ],
  },
  em: {
    kidExplain: '"em-" at the front means "IN" or "TO MAKE"!',
    cousins: [
      { word: 'empathy', gloss: 'feeling inside someone else’s shoes' },
      { word: 'empower', gloss: 'give power to' },
    ],
  },
  mid: {
    kidExplain: '"mid-" at the front means "IN THE MIDDLE"!',
    cousins: [
      { word: 'midnight', gloss: 'middle of the night' },
      { word: 'midday', gloss: 'middle of the day' },
    ],
  },
  semi: {
    kidExplain: '"semi-" at the front means "HALF"!',
    cousins: [
      { word: 'semicircle', gloss: 'half of a circle' },
      { word: 'semifinal', gloss: 'halfway to the final round' },
    ],
  },
  post: {
    kidExplain: '"post-" at the front means "AFTER"!',
    cousins: [
      { word: 'postpone', gloss: 'push to a later time after' },
      { word: 'postgame', gloss: 'after the game' },
    ],
  },
  geo: {
    kidExplain: '"geo-" means "EARTH" or "LAND"—mountains, oceans, and maps!',
    cousins: [
      { word: 'geography', gloss: 'maps and features of Earth' },
      { word: 'geology', gloss: 'study of Earth’s rocks' },
    ],
  },
  bio: {
    kidExplain: '"bio-" means "LIFE" or "LIVING THINGS"—cats, trees, butterflies, and people!',
    cousins: [
      { word: 'biography', gloss: 'true story of someone’s life' },
      { word: 'biology', gloss: 'science of living things' },
    ],
  },
  chron: {
    kidExplain: '"chron-" means "TIME"—like a ticking clock!',
    cousins: [
      { word: 'chronological', gloss: 'in order of time' },
      { word: 'synchronize', gloss: 'happen at the exact same time' },
    ],
  },
  hydro: {
    kidExplain: '"hydro-" means "WATER"!',
    cousins: [
      { word: 'hydrate', gloss: 'drink water' },
      { word: 'hydrant', gloss: 'water pipe for firefighters' },
    ],
  },
  aqua: {
    kidExplain: '"aqua-" means "WATER"—like shiny blue water!',
    cousins: [
      { word: 'aquarium', gloss: 'water tank for fish' },
      { word: 'aquatic', gloss: 'living in water' },
    ],
  },
  therm: {
    kidExplain: '"therm-" means "HEAT" or "WARMTH"!',
    cousins: [
      { word: 'thermometer', gloss: 'checks how hot or warm it is' },
      { word: 'thermos', gloss: 'bottle that keeps soup warm' },
    ],
  },
  photo: {
    kidExplain: '"photo-" means "LIGHT"!',
    cousins: [
      { word: 'photograph', gloss: 'picture made with light' },
      { word: 'photosynthesis', gloss: 'how plants make food from sunlight' },
    ],
  },
  omni: {
    kidExplain: '"omni-" means "ALL" or "EVERYTHING"!',
    cousins: [
      { word: 'omnivore', gloss: 'eats all kinds of food (plants and meat)' },
    ],
  },
};

const SUFFIX_GUIDE: Record<string, MorphemeEntry> = {
  ful: {
    kidExplain: 'Snapping "-ful" onto the end means "FULL OF"—like a cup overflowing with something!',
    cousins: [
      { word: 'playful', gloss: 'full of play' },
      { word: 'helpful', gloss: 'full of help' },
      { word: 'cheerful', gloss: 'full of cheer' },
    ],
  },
  less: {
    kidExplain: 'Snapping "-less" onto the end means "WITHOUT" or "ZERO"—none left at all!',
    cousins: [
      { word: 'fearless', gloss: 'without any fear' },
      { word: 'spotless', gloss: 'without a single spot' },
      { word: 'careless', gloss: 'without being careful' },
    ],
  },
  able: {
    kidExplain: '"-able" at the end means "ABLE TO BE" or "CAN BE DONE"!',
    cousins: [
      { word: 'washable', gloss: 'able to be washed' },
      { word: 'readable', gloss: 'able to be read' },
      { word: 'breakable', gloss: 'able to break' },
    ],
  },
  ible: {
    kidExplain: '"-ible" is "-able"’s twin! It also means "ABLE TO BE"!',
    cousins: [
      { word: 'visible', gloss: 'able to be seen' },
      { word: 'edible', gloss: 'safe and able to be eaten' },
      { word: 'flexible', gloss: 'able to bend' },
    ],
  },
  ness: {
    kidExplain: '"-ness" turns a describing word into a THING or FEELING ("the state of being...")!',
    cousins: [
      { word: 'kindness', gloss: 'being kind' },
      { word: 'happiness', gloss: 'feeling happy' },
      { word: 'darkness', gloss: 'being dark' },
    ],
  },
  ment: {
    kidExplain: '"-ment" turns an action into a RESULT or FEELING!',
    cousins: [
      { word: 'amazement', gloss: 'the feeling of being amazed' },
      { word: 'excitement', gloss: 'the feeling of being excited' },
      { word: 'movement', gloss: 'the act of moving' },
    ],
  },
  ly: {
    kidExplain: '"-ly" at the end tells HOW someone does something ("in a ___ way")!',
    cousins: [
      { word: 'silently', gloss: 'in a silent way' },
      { word: 'bravely', gloss: 'in a brave way' },
      { word: 'gently', gloss: 'in a gentle way' },
    ],
  },
  er: {
    kidExplain: '"-er" at the end often means "A PERSON WHO DOES IT" (or "MORE" when comparing)!',
    cousins: [
      { word: 'teacher', gloss: 'a person who teaches' },
      { word: 'runner', gloss: 'a person who runs' },
      { word: 'faster', gloss: 'more fast' },
    ],
  },
  or: {
    kidExplain: '"-or" at the end means "A PERSON OR THING THAT DOES IT"—just like "-er"!',
    cousins: [
      { word: 'actor', gloss: 'a person who acts' },
      { word: 'inventor', gloss: 'a person who invents' },
      { word: 'protector', gloss: 'one who protects' },
    ],
  },
  ist: {
    kidExplain: '"-ist" at the end means "A SPECIALIST OR PERSON WHO STUDIES OR DOES IT"!',
    cousins: [
      { word: 'artist', gloss: 'a person who makes art' },
      { word: 'scientist', gloss: 'a person who does science' },
      { word: 'pianist', gloss: 'a person who plays piano' },
    ],
  },
  ous: {
    kidExplain: '"-ous" at the end means "FULL OF" or "HAVING LOTS OF"!',
    cousins: [
      { word: 'joyous', gloss: 'full of joy' },
      { word: 'dangerous', gloss: 'full of danger' },
      { word: 'courageous', gloss: 'full of courage' },
    ],
  },
  ious: {
    kidExplain: '"-ious" at the end means "FULL OF"—just like "-ous"!',
    cousins: [
      { word: 'curious', gloss: 'full of curiosity' },
      { word: 'victorious', gloss: 'full of victory' },
    ],
  },
  tion: {
    kidExplain: '"-tion" (sounds like "shun") turns an action into a NOUN (the act or result)!',
    cousins: [
      { word: 'celebration', gloss: 'the act of celebrating' },
      { word: 'creation', gloss: 'something you created' },
      { word: 'protection', gloss: 'keeping safe' },
    ],
  },
  sion: {
    kidExplain: '"-sion" turns an action into a NOUN—just like "-tion"!',
    cousins: [
      { word: 'decision', gloss: 'the choice you decided' },
      { word: 'explosion', gloss: 'when something explodes' },
    ],
  },
  en: {
    kidExplain: '"-en" at the end means "TO MAKE" or "MADE OF"!',
    cousins: [
      { word: 'sharpen', gloss: 'to make sharp' },
      { word: 'brighten', gloss: 'to make bright' },
      { word: 'wooden', gloss: 'made of wood' },
    ],
  },
  ward: {
    kidExplain: '"-ward" at the end points like a compass arrow—it means "IN THE DIRECTION OF"!',
    cousins: [
      { word: 'homeward', gloss: 'heading toward home' },
      { word: 'forward', gloss: 'heading toward the front' },
      { word: 'skyward', gloss: 'heading up toward the sky' },
    ],
  },
  ship: {
    kidExplain: '"-ship" at the end means "A SPECIAL BOND, SKILL, OR STATUS" (not a boat)!',
    cousins: [
      { word: 'friendship', gloss: 'being friends together' },
      { word: 'leadership', gloss: 'the skill of leading' },
      { word: 'companionship', gloss: 'friendly company' },
    ],
  },
  hood: {
    kidExplain: '"-hood" at the end means "A TIME OF LIFE OR GROUP"!',
    cousins: [
      { word: 'childhood', gloss: 'the time of being a child' },
      { word: 'neighborhood', gloss: 'the group of homes near you' },
    ],
  },
  ive: {
    kidExplain: '"-ive" at the end means "LIKES TO DO THAT" or "TENDING TO"!',
    cousins: [
      { word: 'creative', gloss: 'loves creating new ideas' },
      { word: 'protective', gloss: 'loves protecting others' },
      { word: 'active', gloss: 'always moving and acting' },
    ],
  },
  al: {
    kidExplain: '"-al" at the end means "CONNECTED TO" or "LIKE"!',
    cousins: [
      { word: 'magical', gloss: 'full of magic' },
      { word: 'musical', gloss: 'connected to music' },
      { word: 'natural', gloss: 'from nature' },
    ],
  },
  ic: {
    kidExplain: '"-ic" at the end means "LIKE" or "HAVING TO DO WITH"!',
    cousins: [
      { word: 'heroic', gloss: 'brave like a hero' },
      { word: 'artistic', gloss: 'good at art' },
    ],
  },
  ity: {
    kidExplain: '"-ity" at the end turns a describing word into a QUALITY or THING!',
    cousins: [
      { word: 'curiosity', gloss: 'being curious' },
      { word: 'creativity', gloss: 'being creative' },
    ],
  },
  ty: {
    kidExplain: '"-ty" at the end means "THE STATE OF BEING"!',
    cousins: [
      { word: 'safety', gloss: 'being safe' },
      { word: 'loyalty', gloss: 'being loyal' },
    ],
  },
  ize: {
    kidExplain: '"-ize" at the end means "TO MAKE" or "TO TURN INTO"!',
    cousins: [
      { word: 'memorize', gloss: 'put into your memory' },
      { word: 'organize', gloss: 'make neat and in order' },
    ],
  },
  fy: {
    kidExplain: '"-fy" (or "-ify") at the end means "TO MAKE"!',
    cousins: [
      { word: 'simplify', gloss: 'make simple' },
      { word: 'magnify', gloss: 'make look bigger' },
    ],
  },
  est: {
    kidExplain: '"-est" at the end means "THE VERY MOST" out of everyone!',
    cousins: [
      { word: 'bravest', gloss: 'the most brave' },
      { word: 'fastest', gloss: 'the most fast' },
    ],
  },
  y: {
    kidExplain: '"-y" at the end means "FULL OF" or "LIKE"!',
    cousins: [
      { word: 'sunny', gloss: 'full of sunshine' },
      { word: 'stormy', gloss: 'full of storms' },
      { word: 'fluffy', gloss: 'soft like fluff' },
    ],
  },
  ance: {
    kidExplain: '"-ance" at the end turns an action into a THING or QUALITY!',
    cousins: [
      { word: 'assistance', gloss: 'giving help' },
      { word: 'appearance', gloss: 'how someone looks' },
    ],
  },
  ence: {
    kidExplain: '"-ence" at the end turns an action or trait into a THING or QUALITY!',
    cousins: [
      { word: 'patience', gloss: 'being patient' },
      { word: 'confidence', gloss: 'believing in yourself' },
    ],
  },
  ent: {
    kidExplain: '"-ent" (or "-ant") at the end describes what something is doing or like!',
    cousins: [
      { word: 'confident', gloss: 'feeling sure of yourself' },
      { word: 'patient', gloss: 'waiting calmly' },
    ],
  },
  ant: {
    kidExplain: '"-ant" at the end describes someone or something that does that action!',
    cousins: [
      { word: 'assistant', gloss: 'a helper' },
      { word: 'brilliant', gloss: 'shining super bright' },
    ],
  },
  ary: {
    kidExplain: '"-ary" at the end means "CONNECTED TO" or "A PLACE FOR"!',
    cousins: [
      { word: 'library', gloss: 'a place for books' },
      { word: 'imaginary', gloss: 'made in your imagination' },
    ],
  },
};

const ROOT_GUIDE: Record<string, MorphemeEntry> = {
  dict: {
    kidExplain: '"dict" is an ancient root that means "SAY" or "SPEAK"!',
    cousins: [
      { word: 'dictionary', gloss: 'a book of words we say' },
      { word: 'predict', gloss: 'say before it happens' },
    ],
  },
  port: {
    kidExplain: '"port" means "CARRY"—imagine a little backpack carrying things around!',
    cousins: [
      { word: 'portable', gloss: 'easy to carry' },
      { word: 'transport', gloss: 'carry across to a new place' },
      { word: 'export', gloss: 'carry goods out' },
    ],
  },
  struct: {
    kidExplain: '"struct" means "BUILD"—like stacking strong castle blocks!',
    cousins: [
      { word: 'construct', gloss: 'build together' },
      { word: 'structure', gloss: 'something that is built' },
      { word: 'instruct', gloss: 'build knowledge inside someone' },
    ],
  },
  spect: {
    kidExplain: '"spect" means "LOOK" or "WATCH CLOSELY"—open your detective eyes!',
    cousins: [
      { word: 'inspect', gloss: 'look closely inside' },
      { word: 'spectator', gloss: 'someone watching a game' },
      { word: 'respect', gloss: 'look up to someone' },
    ],
  },
  vis: {
    kidExplain: '"vis" (and "vid") means "SEE"!',
    cousins: [
      { word: 'visible', gloss: 'able to be seen' },
      { word: 'vision', gloss: 'eyesight / seeing' },
      { word: 'video', gloss: 'moving pictures you see' },
    ],
  },
  vid: {
    kidExplain: '"vid" (and "vis") means "SEE"!',
    cousins: [
      { word: 'video', gloss: 'pictures you watch and see' },
      { word: 'evidence', gloss: 'clues you can clearly see' },
    ],
  },
  aud: {
    kidExplain: '"aud" means "HEAR" or "LISTEN"—perk up your cat ears!',
    cousins: [
      { word: 'audience', gloss: 'people listening to a show' },
      { word: 'audio', gloss: 'sound you hear' },
      { word: 'audible', gloss: 'loud enough to hear' },
    ],
  },
  graph: {
    kidExplain: '"graph" means "WRITE" or "DRAW"!',
    cousins: [
      { word: 'autograph', gloss: 'writing your own name' },
      { word: 'biography', gloss: 'a written story of someone’s life' },
      { word: 'photograph', gloss: 'a picture drawn by light' },
    ],
  },
  scope: {
    kidExplain: '"scope" means "LOOK" or "A TOOL FOR SEEING"!',
    cousins: [
      { word: 'telescope', gloss: 'see stars far away' },
      { word: 'microscope', gloss: 'see tiny things up close' },
    ],
  },
  rupt: {
    kidExplain: '"rupt" means "BREAK" or "BURST"—BOOM!',
    cousins: [
      { word: 'erupt', gloss: 'burst out like a volcano' },
      { word: 'interrupt', gloss: 'break into someone’s talking' },
      { word: 'rupture', gloss: 'split or burst open' },
    ],
  },
  fract: {
    kidExplain: '"fract" (and "frag") means "BREAK INTO PIECES"!',
    cousins: [
      { word: 'fraction', gloss: 'a piece broken from a whole' },
      { word: 'fracture', gloss: 'a crack or break' },
      { word: 'fragile', gloss: 'breaks very easily' },
    ],
  },
  frag: {
    kidExplain: '"frag" means "BREAK"—handle it super gently!',
    cousins: [
      { word: 'fragile', gloss: 'easy to break' },
      { word: 'fragment', gloss: 'a tiny broken piece' },
    ],
  },
  scrib: {
    kidExplain: '"scrib" (and "script") means "WRITE"!',
    cousins: [
      { word: 'scribble', gloss: 'write fast and messy' },
      { word: 'describe', gloss: 'write or paint a picture with words' },
    ],
  },
  script: {
    kidExplain: '"script" means "WRITING"!',
    cousins: [
      { word: 'script', gloss: 'written lines for a play' },
      { word: 'postscript', gloss: 'note written after a letter (P.S.)' },
    ],
  },
  tract: {
    kidExplain: '"tract" means "PULL" or "DRAG"—like a strong farm tractor!',
    cousins: [
      { word: 'tractor', gloss: 'a machine that pulls heavy loads' },
      { word: 'attract', gloss: 'pull toward you like a magnet' },
      { word: 'subtract', gloss: 'pull away a number' },
    ],
  },
  mit: {
    kidExplain: '"mit" (and "miss") means "SEND"!',
    cousins: [
      { word: 'transmit', gloss: 'send a signal across' },
      { word: 'permit', gloss: 'let go / allow' },
    ],
  },
  miss: {
    kidExplain: '"miss" (and "mit") means "SEND"!',
    cousins: [
      { word: 'mission', gloss: 'a special job you are sent to do' },
      { word: 'dismiss', gloss: 'send everyone home' },
    ],
  },
  cred: {
    kidExplain: '"cred" means "BELIEVE" or "TRUST"!',
    cousins: [
      { word: 'incredible', gloss: 'so amazing it is hard to believe' },
      { word: 'credit', gloss: 'trusting someone' },
    ],
  },
  ject: {
    kidExplain: '"ject" means "THROW" or "LAUNCH"!',
    cousins: [
      { word: 'eject', gloss: 'throw or pop out' },
      { word: 'reject', gloss: 'throw back / say no to' },
    ],
  },
  duc: {
    kidExplain: '"duc" (and "duct") means "LEAD" or "GUIDE"!',
    cousins: [
      { word: 'conductor', gloss: 'leads a train or orchestra' },
      { word: 'educate', gloss: 'lead someone into learning' },
    ],
  },
  duct: {
    kidExplain: '"duct" means "LEAD" or "GUIDE"!',
    cousins: [
      { word: 'conductor', gloss: 'leads the music or train' },
      { word: 'aqueduct', gloss: 'guides water across' },
    ],
  },
  path: {
    kidExplain: '"path" means "FEELING" in Greek!',
    cousins: [
      { word: 'empathy', gloss: 'sharing someone else’s feelings' },
      { word: 'sympathy', gloss: 'caring about someone’s sad feelings' },
    ],
  },
  lum: {
    kidExplain: '"lum" (and "luc") means "LIGHT" or "GLOW"!',
    cousins: [
      { word: 'illuminate', gloss: 'light up brightly' },
      { word: 'luminous', gloss: 'glowing with soft light' },
    ],
  },
  pos: {
    kidExplain: '"pos" (and "pon") means "PUT" or "PLACE"!',
    cousins: [
      { word: 'compose', gloss: 'put music or words together' },
      { word: 'position', gloss: 'the spot where something is placed' },
    ],
  },
  serv: {
    kidExplain: '"serv" means "KEEP SAFE" or "WATCH OVER"!',
    cousins: [
      { word: 'preserve', gloss: 'keep safe so it lasts' },
      { word: 'observe', gloss: 'watch carefully' },
    ],
  },
  ced: {
    kidExplain: '"ced" (and "ceed") means "GO" or "MOVE"!',
    cousins: [
      { word: 'precede', gloss: 'go before something else' },
      { word: 'proceed', gloss: 'go forward' },
    ],
  },
  vert: {
    kidExplain: '"vert" (and "vers") means "TURN"!',
    cousins: [
      { word: 'reverse', gloss: 'turn backward' },
      { word: 'convert', gloss: 'turn into something new' },
    ],
  },
  ped: {
    kidExplain: '"ped" means "FOOT"!',
    cousins: [
      { word: 'pedal', gloss: 'what your foot pushes on a bike' },
      { word: 'pedestrian', gloss: 'a person walking on foot' },
    ],
  },
  phon: {
    kidExplain: '"phon" means "SOUND" or "VOICE"!',
    cousins: [
      { word: 'telephone', gloss: 'hear a voice from far away' },
      { word: 'microphone', gloss: 'makes a quiet voice sound loud' },
    ],
  },
  meter: {
    kidExplain: '"meter" means "MEASURE"!',
    cousins: [
      { word: 'thermometer', gloss: 'measures heat' },
      { word: 'centimeter', gloss: 'tiny measure on a ruler' },
    ],
  },
  terr: {
    kidExplain: '"terr" means "LAND" or "GROUND"!',
    cousins: [
      { word: 'territory', gloss: 'a Clan’s own land' },
      { word: 'terrain', gloss: 'the shape of the ground' },
    ],
  },
  viv: {
    kidExplain: '"viv" (and "vit") means "LIVE" or "ALIVE"!',
    cousins: [
      { word: 'survive', gloss: 'stay alive through danger' },
      { word: 'vivid', gloss: 'bright and full of life' },
    ],
  },
  mot: {
    kidExplain: '"mot" (and "mov") means "MOVE"!',
    cousins: [
      { word: 'motion', gloss: 'moving around' },
      { word: 'motor', gloss: 'engine that makes things move' },
    ],
  },
  voc: {
    kidExplain: '"voc" means "VOICE" or "CALL"!',
    cousins: [
      { word: 'vocal', gloss: 'using your voice' },
      { word: 'vocabulary', gloss: 'all the words you know and say' },
    ],
  },
  grad: {
    kidExplain: '"grad" (and "gress") means "STEP"!',
    cousins: [
      { word: 'gradual', gloss: 'changing step by little step' },
      { word: 'progress', gloss: 'stepping forward' },
    ],
  },
  temp: {
    kidExplain: '"temp" means "TIME"!',
    cousins: [
      { word: 'temporary', gloss: 'lasting only for a short time' },
      { word: 'tempo', gloss: 'the speed/time of music' },
    ],
  },
  fer: {
    kidExplain: '"fer" means "CARRY" or "BRING"!',
    cousins: [
      { word: 'transfer', gloss: 'carry across to another spot' },
      { word: 'ferry', gloss: 'a boat that carries cars across water' },
    ],
  },
  pel: {
    kidExplain: '"pel" (and "puls") means "PUSH" or "DRIVE"!',
    cousins: [
      { word: 'propel', gloss: 'push forward fast' },
      { word: 'repel', gloss: 'push back away' },
    ],
  },
  stat: {
    kidExplain: '"stat" means "STAND" or "STAY STILL"!',
    cousins: [
      { word: 'statue', gloss: 'a figure standing completely still' },
      { word: 'station', gloss: 'a place where trains stop and stand' },
    ],
  },
  magn: {
    kidExplain: '"magn" means "BIG" or "GREAT"!',
    cousins: [
      { word: 'magnify', gloss: 'make tiny things look huge' },
      { word: 'magnificent', gloss: 'grand and amazing' },
    ],
  },
  min: {
    kidExplain: '"min" means "SMALL" or "TINY"!',
    cousins: [
      { word: 'miniature', gloss: 'super tiny version' },
      { word: 'minimum', gloss: 'the smallest amount' },
    ],
  },
  nov: {
    kidExplain: '"nov" means "NEW"!',
    cousins: [
      { word: 'novel', gloss: 'a brand-new story or fresh idea' },
      { word: 'innovate', gloss: 'invent something new' },
    ],
  },
  fin: {
    kidExplain: '"fin" means "END"!',
    cousins: [
      { word: 'finish', gloss: 'reach the end' },
      { word: 'final', gloss: 'the very last one at the end' },
    ],
  },
  sign: {
    kidExplain: '"sign" means "MARK" or "SIGNAL"!',
    cousins: [
      { word: 'signal', gloss: 'a secret mark or wave' },
      { word: 'signature', gloss: 'your own special name mark' },
    ],
  },
  sol: {
    kidExplain: '"sol" can mean "ALONE" (like solo) or "SUN" (like solar)!',
    cousins: [
      { word: 'solo', gloss: 'singing all alone' },
      { word: 'solar', gloss: 'energy from the sun' },
    ],
  },
  cur: {
    kidExplain: '"cur" means "CARE" or "RUN"!',
    cousins: [
      { word: 'curious', gloss: 'caring to find out more' },
      { word: 'current', gloss: 'water running in a river' },
    ],
  },
  clar: {
    kidExplain: '"clar" means "CLEAR" or "BRIGHT"!',
    cousins: [
      { word: 'clarify', gloss: 'make crystal clear' },
      { word: 'declare', gloss: 'announce loud and clear' },
    ],
  },
  val: {
    kidExplain: '"val" means "STRONG" or "WORTH A LOT"!',
    cousins: [
      { word: 'valuable', gloss: 'worth a lot of treasure' },
      { word: 'valiant', gloss: 'strong and brave' },
    ],
  },
  fragil: {
    kidExplain: '"frag" means "EASY TO BREAK"!',
    cousins: [
      { word: 'fragile', gloss: 'breaks easily' },
      { word: 'fragment', gloss: 'broken little piece' },
    ],
  },
  loc: {
    kidExplain: '"loc" means "PLACE"!',
    cousins: [
      { word: 'locate', gloss: 'find the exact place' },
      { word: 'local', gloss: 'right in your neighborhood place' },
    ],
  },
  form: {
    kidExplain: '"form" means "SHAPE"!',
    cousins: [
      { word: 'transform', gloss: 'change into a new shape' },
      { word: 'uniform', gloss: 'everyone looking the same shape/style' },
    ],
  },
  tain: {
    kidExplain: '"tain" (and "ten") means "HOLD" or "KEEP"!',
    cousins: [
      { word: 'contain', gloss: 'hold inside' },
      { word: 'maintain', gloss: 'keep holding steady' },
    ],
  },
  ven: {
    kidExplain: '"ven" (and "vent") means "COME"!',
    cousins: [
      { word: 'adventure', gloss: 'exciting things coming your way' },
      { word: 'invent', gloss: 'come up with something new' },
    ],
  },
  vent: {
    kidExplain: '"vent" means "COME" (or an opening for air)!',
    cousins: [
      { word: 'prevent', gloss: 'step in before it comes' },
      { word: 'event', gloss: 'something special that comes along' },
    ],
  },
  geo: PREFIX_GUIDE.geo,
  bio: PREFIX_GUIDE.bio,
  chron: PREFIX_GUIDE.chron,
  aqua: PREFIX_GUIDE.aqua,
  therm: PREFIX_GUIDE.therm,
  bene: PREFIX_GUIDE.bene,
  mal: PREFIX_GUIDE.mal,
  tele: PREFIX_GUIDE.tele,
  micro: PREFIX_GUIDE.micro,
};

function cleanMorphemeKey(piece: string): string[] {
  const raw = piece.toLowerCase().replace(/[^a-z/]/g, '');
  if (!raw) return [];
  const candidates = raw.split('/').filter(Boolean);
  return candidates;
}

export function lookupMorpheme(
  piece: string,
  role: 'prefix' | 'base' | 'suffix',
  targetWord?: string
): MorphemeEntry | null {
  const keys = cleanMorphemeKey(piece);
  const targetLower = (targetWord || '').toLowerCase();

  const filterTarget = (entry: MorphemeEntry): MorphemeEntry => ({
    kidExplain: entry.kidExplain,
    cousins: entry.cousins.filter((c) => c.word.toLowerCase() !== targetLower),
  });

  const orderedMaps =
    role === 'prefix'
      ? [PREFIX_GUIDE, ROOT_GUIDE]
      : role === 'suffix'
        ? [SUFFIX_GUIDE, ROOT_GUIDE]
        : [ROOT_GUIDE, PREFIX_GUIDE, SUFFIX_GUIDE];

  for (const map of orderedMaps) {
    for (const k of keys) {
      if (map[k]) return filterTarget(map[k]);
    }
  }
  return null;
}
