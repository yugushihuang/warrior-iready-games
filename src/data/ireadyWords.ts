import { SpellMode, SpellQuestion, VocabQuestion, WordPart } from '../types';
import { BASELINE_90 } from './baselineQuestions';

type IReadyWordTuple = [
  word: string,
  tier: 1 | 2 | 3,
  def: string,
  morphStr: string,
  syns: [string, string],
  ants: [string, string],
  sentence: string,
  clueWords: string,
  cloze: string,
  syl: string,
  mis: [string, string, string],
  spellRule: string,
  trick: string
];

type ExtraSpellingTuple = [
  word: string,
  tier: 1 | 2 | 3,
  def: string,
  syl: string,
  mis: [string, string, string],
  rule: string,
  misSentence: string,
  cloze: string
];

export const IREADY_WORDS: IReadyWordTuple[] = [
  // Tier 1: Level D (535 - 555) - 30 words
  ['serene',1,'calm, peaceful, and untroubled','base:seren = calm',['peaceful','tranquil'],['stormy','chaotic'],'Before dawn, the lake looked <u>serene</u>, with smooth water reflecting the quiet moon.','smooth water reflecting the quiet moon','After the storm passed, the camp grew ____ and quiet.','se-rene',['sereen','seriene','serane'],"Long 'e' at the end uses silent-e (-ene).",'Serene sounds like a quiet, calm stream!'],
  ['secluded',1,'away from crowds or activity; private','prefix:se- = apart|base:clud = shut|suffix:-ed = state',['isolated','private'],['crowded','public'],'The healer gathered rare herbs in a <u>secluded</u> hollow far from busy trails.','far from busy trails','StarClan spoke inside a ____ cave away from camp noise.','se-clud-ed',['seclueded','sekluded','secludid'],'Prefix se- + clud (drop silent e before -ed).','SE- (apart) + CLUD (shut) = shut away in a quiet spot!'],
  ['restricted',1,'limited; not allowed to everyone','prefix:re- = back|base:strict = bind|suffix:-ed = state',['limited','forbidden'],['permitted','open'],'Crossing the Thunderpath was <u>restricted</u> because leaders banned kits from going near it.','leaders banned kits from going near it','Hunting near the gorge is ____ during spring floods.','re-strict-ed',['restrickted','restrikted','restrictid'],"Root strict uses 'ct', never 'ckt'.",'STRICT rules limit where you can go—RESTRICTED means limited!'],
  ['astonished',1,'filled with sudden great surprise','base:astonish = amaze|suffix:-ed = feeling',['amazed','shocked'],['unimpressed','bored'],'The Clan was <u>astonished</u> when a tiny kit leaped high, leaving every cat staring with wide eyes.','leaving every cat staring with wide eyes','Firestar was ____ to see snow falling in summer.','as-ton-ished',['astonnished','astonishd','astonised'],"Single 'n' in astonish; add -ed without doubling.",'Astonished = completely amazed and stunned!'],
  ['despise',1,'to dislike strongly; look down upon','prefix:de- = down|base:spis = look',['detest','scorn'],['admire','respect'],'Honest warriors <u>despise</u> lying at Gatherings, for breaking the code brings shame.','breaking the code brings shame','Elders ____ traitors who steal prey from kits.','de-spise',['despize','dispise','despies'],'Ends in -ise (silent e makes long i).','DE- (down) + SPISE (look) = look down on something you hate!'],
  ['boundary',1,'a line marking the edge of an area','base:bound = limit|suffix:-ary = place',['border','frontier'],['center','interior'],'Patrols refresh scent along the stream that forms the <u>boundary</u> separating two Clans.','separating two Clans','Crossing the scent ____ without permission starts trouble.','bound-a-ry',['boundry','boundery','baundary'],"Keep the 'a' in -ary: bound-a-ry.","A boundary is the outer border line of your Clan's territory!"],
  ['dominate',1,'to rule over or be strongest in a group','base:domin = master|suffix:-ate = act',['control','command'],['submit','obey'],'Giant oaks towered above the pines and seemed to <u>dominate</u> the entire forest clearing.','towered above the pines','A greedy leader tries to ____ and rule over neighboring Clans.','dom-i-nate',['domminate','domenat','domanate'],"Single 'm' + 'i' in dom-i-nate.",'Dominate = be the boss or master over others!'],
  ['foresee',1,'to know or see before something happens','prefix:fore- = before|base:see = look',['predict','anticipate'],['overlook','ignore'],'Staring into the Moonpool, she could <u>foresee</u> winter frost weeks before any leaf fell.','weeks before any leaf fell','Wise leaders ____ danger and store extra herbs.','fore-see',['forsee','foursee','foresea'],"Prefix fore- (before) keeps its silent 'e'.",'FORE- (before) + SEE = see the future BEFORE it happens!'],
  ['interfere',1,'to meddle or get in the way unasked','prefix:inter- = between|base:fer = carry',['meddle','intrude'],['assist','support'],'StarClan refused to <u>interfere</u>, letting the apprentices solve the puzzle on their own.','letting the apprentices solve the puzzle on their own','Do not ____ when another cat is stalking prey!','in-ter-fere',['interfear','interfeer','intarfere'],'Ends in -fere (silent e), not -fear.','INTER- (between) = stepping right between others uninvited!'],
  ['transformation',1,'a complete change in form or nature','prefix:trans- = across|base:form = shape|suffix:-ation = process',['change','makeover'],['sameness','permanence'],'The young apprentice had a huge <u>transformation</u>, turning from a clumsy kit into a swift hunter.','turning from a clumsy kit into a swift hunter','Newleaf brings a bright ____ to bare branches.','trans-for-ma-tion',['transformasion','transfarmation','transformashun'],"Noun ending -tion always uses 't'.",'TRANS- (change) + FORM (shape) = changing into a brand-new form!'],
  ['portable',1,'light and easy to carry around','base:port = carry|suffix:-able = able to be',['movable','handy'],['immovable','anchored'],'The healer packed herbs into a <u>portable</u> bundle she could carry in her jaws on journeys.','carry in her jaws on journeys','Apprentices wove ____ moss nests for traveling patrols.','port-a-ble',['portible','porteble','portabel'],'Root port (carry) takes -able.','PORT (carry) + -ABLE = able to be carried anywhere!'],
  ['assistance',1,'help or support given to someone','base:assist = help|suffix:-ance = state',['aid','support'],['hindrance','harm'],'When rocks trapped a kit, WindClan gave <u>assistance</u> by helping dig away heavy stones.','helping dig away heavy stones','Even the bravest deputy needs ____ from clanmates.','as-sis-tance',['assistence','asistance','assistense'],"Double 's' in assist + -ance (not -ence).",'Assist = help; Assistance = helping hand!'],
  ['exceed',1,'to go beyond a limit or expectation','prefix:ex- = beyond|base:ceed = go',['surpass','outdo'],['fall short','trail'],'Her hunting score did <u>exceed</u> the goal, climbing well past the required twenty mice.','climbing well past the required twenty mice','Try to ____ your personal best on every patrol.','ex-ceed',['excede','exseed','ecxeed'],'Only three words end in -ceed: exceed, proceed, succeed.','EX- (beyond) + CEED (go) = go past the limit!'],
  ['discontinue',1,'to stop doing or making something','prefix:dis- = stop|base:continue = keep going',['stop','end'],['continue','resume'],'Leaders chose to <u>discontinue</u> night patrols, ending all midnight walks until spring.','ending all midnight walks until spring','We must ____ crossing the frozen river now.','dis-con-tin-ue',['discontinu','disscontinue','discontinew'],'Prefix dis- + continue (ends in -ue).','DIS- stops CONTINUE—so discontinue means STOP!'],
  ['maintain',1,'to keep in good condition or keep up','base:main = hand|base:tain = hold',['preserve','keep'],['neglect','abandon'],'Warriors <u>maintain</u> the camp walls daily, repairing every gap before dusk.','repairing every gap before dusk','Patrols ____ border scent marks every morning.','main-tain',['maintane','miantain','mantain'],"Two 'ai' vowel teams: main-tain.",'Maintain = keep holding something in great shape!'],
  ['intend',1,'to plan or mean to do something','prefix:in- = toward|base:tend = stretch',['plan','aim'],['hesitate','neglect'],'I <u>intend</u> to become deputy, planning every step of my training carefully.','planning every step of my training carefully','The elders ____ to tell stories under the stars.','in-tend',['intind','intened','entend'],"Short 'e' sound in -tend.",'Intend = plan or aim in your mind!'],
  ['explore',1,'to travel through an area to learn about it','prefix:ex- = out|base:plore = search',['investigate','search'],['ignore','avoid'],'Scouts went to <u>explore</u> the distant gorge, searching every cave for unknown paths.','searching every cave for unknown paths','Apprentices love to ____ new territory safely.','ex-plore',['exploar','exsplore','explorre'],"No 's' after ex-: ex-plore.",'Explore = search around new lands to discover clues!'],
  ['submit',1,'to give in to authority or hand in work','prefix:sub- = under|base:mit = send',['yield','surrender'],['resist','defy'],"Rogues had to <u>submit</u> to the Clan's rules, giving in rather than fighting.",'giving in rather than fighting','Never ____ to fear when protecting kits.','sub-mit',['submitt','submet','submite'],"Single 't' at the end of submit.","SUB- (under) + MIT (send) = bow under someone's rules or hand work in!"],
  ['resistance',1,'the act of fighting against something','prefix:re- = back|base:sist = stand|suffix:-ance = act',['opposition','defense'],['surrender','obedience'],'RiverClan met fierce <u>resistance</u> as defenders stood firm and pushed invaders back.','pushed invaders back','Strong tree roots offer ____ against howling wind.','re-sis-tance',['resistence','rezistance','resistanse'],'Ends in -ance (like assistance).','RE- (back) + SIST (stand) = standing back up to push against trouble!'],
  ['prediction',1,'a statement about what will happen later','prefix:pre- = before|base:dict = say|suffix:-ion = result',['forecast','prophecy'],['memory','history'],"The healer's <u>prediction</u> came true when snow arrived exactly as she foretold.",'exactly as she foretold','Her ____ about the storm saved the camp.','pre-dic-tion',['predicshun','predicsion','predicktion'],'Root dict + -ion = -diction.','PRE- (before) + DICT (say) = saying what will happen BEFORE it happens!'],
  ['temporary',1,'lasting only for a short time','base:tempor = time|suffix:-ary = relating to',['brief','short-term'],['permanent','lasting'],'Their leaf shelter was <u>temporary</u>, meant only for one rainy night before moving on.','meant only for one rainy night','A ____ truce lasts only until the moon sets.','tem-po-rar-y',['temperary','temporery','tempory'],"Keep the 'o' and 'a': tem-po-rar-y.",'TEMPOR (time) = lasting only for a short time!'],
  ['blunder',1,'a careless or foolish mistake','base:blund = stumble',['mistake','error'],['triumph','success'],'Stepping on a dry twig was a costly <u>blunder</u> that ruined the entire ambush.','ruined the entire ambush','Learn from every ____ and train harder.','blun-der',['blundar','blundor','blunderer'],'Ends in -er.','A blunder is a big oops mistake!'],
  ['cautious',1,'careful to avoid danger or mistakes','base:caut = care|suffix:-ious = full of',['careful','wary'],['reckless','careless'],'Always stay <u>cautious</u> near the Thunderpath, looking both ways before crossing.','looking both ways before crossing','A ____ tracker checks carefully for traps before stepping forward.','cau-tious',['causious','cautous','cautios'],'Uses -tious for the /shus/ ending.','Cautious = full of caution and care!'],
  ['distant',1,'far away in space or time','prefix:di- = apart|base:st = stand|suffix:-ant = being',['faraway','remote'],['nearby','adjacent'],'Only <u>distant</u> mountains showed on the horizon, miles beyond Clan borders.','miles beyond Clan borders','Wolves howled in the ____ hills.','dis-tant',['distent','distint','dissent'],'Ends in -ant (like distance).','Distant = far in the distance!'],
  ['eager',1,'wanting very much to do something','base:eag = keen',['enthusiastic','keen'],['reluctant','unwilling'],'Apprentices were <u>eager</u> to patrol, bouncing excitedly at the camp entrance.','bouncing excitedly at the camp entrance','Every young warrior is ____ to master new words.','ea-ger',['eagar','eeger','ieger'],"Starts with 'ea' and ends in -er.","Eager beavers can't wait to get started!"],
  ['reluctant',1,'unwilling and hesitant to do something','prefix:re- = back|base:luct = struggle|suffix:-ant = being',['hesitant','unwilling'],['eager','willing'],'The kit was <u>reluctant</u> to taste bitter herbs, pulling back every time.','pulling back every time','Never be ____ to ask for help.','re-luc-tant',['reluctent','reluktant','reluctint'],'Ends in -ant.','Reluctant = holding back and not wanting to do it!'],
  ['grief',1,'deep sorrow caused by a loss','base:grief = heavy sorrow',['sorrow','heartache'],['joy','delight'],'Deep <u>grief</u> filled the hollow as cats mourned the fallen elder.','mourned the fallen elder','Kind friends comfort one another in times of ____.','grief',['greif','greef','greaf'],"Follows 'i before e' (grief).",'Grief = heavy heartache after a sad loss.'],
  ['outline',1,'the outer shape or main summary plan','prefix:out- = outer|base:line = stroke',['sketch','summary'],['detail','interior'],'We saw only the dark <u>outline</u> of a badger, just its outer shape against the moon.','just its outer shape against the moon','First write a brief ____ before telling the full tale.','out-line',['outlien','owtline','outlyne'],'Compound word: out + line.','OUT + LINE = the outer line or basic plan!'],
  ['heroic',1,'very brave and noble','base:hero = hero|suffix:-ic = like',['brave','courageous'],['cowardly','timid'],'Saving three kits from the river was a <u>heroic</u> deed remembered in legends.','remembered in legends','Songbirds sing of ____ rescues at Fourtrees.','he-ro-ic',['heroeic','heroick','hiroeic'],"Base hero + -ic (no 'k').",'HERO + -IC = acting like a true hero!'],
  ['frantic',1,'wild with fear, hurry, or worry','base:frant = frenzied|suffix:-ic = like',['panicked','frenzied'],['calm','serene'],'The queen grew <u>frantic</u> when her kit went missing, dashing wildly around camp.','dashing wildly around camp','____ birds fluttered away from the hawk.','fran-tic',['frantick','frantek','franticc'],"Adjectives ending in -ic take no 'k'.",'Frantic = running around wildly in panic!'],

  // Tier 2: Level E (556 - 579) - 40 words
  ['peril',2,'serious and immediate danger','base:peril = trial, danger',['danger','hazard'],['safety','security'],'Crossing the frozen gorge put patrols in grave <u>peril</u> above icy rapids.','above icy rapids','A prophecy warned that the forest faced great ____.','per-il',['perril','perel','peral'],"Single 'r' in per-il.",'Peril = danger! Remember perilOUS = full of danger!'],
  ['adjacent',2,'next to or very close to something','prefix:ad- = near|base:jac = lie|suffix:-ent = being',['neighboring','bordering'],['distant','remote'],"The apprentices' den stood <u>adjacent</u> to the nursery, sharing the same boulder wall.",'sharing the same boulder wall',"RiverClan hunted reeds ____ to ThunderClan's border.",'ad-ja-cent',['ajacent','adjasent','adjacant'],"Keep silent 'd' in ad- and use -cent.",'Adjacent = right next door!'],
  ['competent',2,'having the skill to do something well','prefix:com- = together|base:pet = fit|suffix:-ent = quality',['capable','skilled'],['incompetent','helpless'],'The young apprentice proved she was a <u>competent</u> tracker who followed faint trails with ease.','followed faint trails with ease','The leader chose a skilled, ____ deputy who knew every patrol rule.','com-pe-tent',['compitent','competant','compotent'],"Middle vowel is 'e', ending is -ent.",'Competent = skilled and capable of doing the job!'],
  ['seized',2,'took hold of suddenly and forcefully','base:seiz = grasp|suffix:-ed = past',['grabbed','snatched'],['released','freed'],"The warrior leaped and <u>seized</u> the hawk's wing tightly in her jaws.",'tightly in her jaws','The fox ____ the rabbit before the patrol arrived.','seized',['siezed','seazed','ceized'],'Exception to i-before-e: s-e-i-z-e-d!','Seized = grabbed tightly right away!'],
  ['preceding',2,'coming or happening just before','prefix:pre- = before|base:ced = go|suffix:-ing = action',['previous','prior'],['following','subsequent'],'During the <u>preceding</u> moon, before snow fell, the forest had been warm and green.','before snow fell','The elder recalled events from the ____ season.','pre-ced-ing',['preceeding','preseding','precedeing'],"Drop silent 'e' from precede before -ing.",'PRE- (before) + CED (go) = going right BEFORE!'],
  ['hinder',2,'to slow down or make harder','base:hinder = keep back',['obstruct','impede'],['aid','encourage'],'Tangled briars and mud tried to <u>hinder</u> the runners, slowing every stride.','slowing every stride','A sore paw will ____ a cat from climbing.','hin-der',['hindar','hindor','hindre'],'Ends in -der.','Hinder = hold behind and slow someone down!'],
  ['calamity',2,'a terrible event causing wide damage','base:calam = disaster|suffix:-ity = state',['disaster','catastrophe'],['blessing','miracle'],'Wildfire swept the pines, uniting Clans to survive the <u>calamity</u> that burned camps.','that burned camps','Sickness in the nursery would be a terrible ____.','ca-lam-i-ty',['calamaty','callamity','calamety'],"Single 'l', vowel 'i' before -ty.",'Calamity = a huge disaster!'],
  ['seldom',2,'rarely; not very often','base:seldom = rare',['rarely','infrequently'],['frequently','always'],'RiverClan <u>seldom</u> hunts on dry moors, preferring to catch silver fish every day.','preferring to catch silver fish every day','Badgers ____ appear in bright noon sunlight.','sel-dom',['seldome','seldum','selldom'],'Ends in -dom (like kingdom, freedom).','Seldom = hardly ever / rarely!'],
  ['decline',2,'to grow smaller or weaker; politely refuse','prefix:de- = down|base:clin = lean',['decrease','drop'],['increase','flourish'],'As frost hardened soil, mice began to <u>decline</u>, leaving fewer prey animals.','leaving fewer prey animals','Prey numbers often ____ during freezing winters.','de-cline',['deklein','deklne','dicline'],'Prefix de- + cline (silent e).','DE- (down) + CLINE (slope) = sloping downward!'],
  ['cordial',2,'warm, polite, and genuinely friendly','base:cord = heart|suffix:-ial = relating to',['friendly','gracious'],['hostile','bitter'],'Despite rivalry, the healers shared a <u>cordial</u> greeting and traded tips warmly.','traded tips warmly','At full-moon truces, leaders exchange ____ welcomes.','cor-di-al',['cordjal','cordiel','kordial'],'Root cord (heart) + -ial.','CORD (heart) = warm from the heart!'],
  ['spectator',2,'someone watching an event without joining','base:spect = look|suffix:-ator = person',['observer','onlooker'],['participant','competitor'],'While kits sparred, each elder sat as a <u>spectator</u> watching every move.','watching every move','Do not sit as a ____—join the patrol!','spec-ta-tor',['spectater','spektator','spectatur'],'Ends in -or (agent noun).','SPECT (look, like spectacles) = a person who watches!'],
  ['rupture',2,'to break or burst suddenly','base:rupt = break|suffix:-ure = act',['burst','fracture'],['mend','unite'],'A sudden <u>rupture</u> in the dam sent rushing water bursting across the banks.','rushing water bursting across the banks','Breaking a solemn promise can ____ Clan trust.','rup-ture',['rupcher','ruptur','ruptre'],'Sounds like /chur/, spelled -ture.','RUPT = break/burst (like eRUPT or interRUPT)!'],
  ['contradict',2,'to say the opposite of what was said','prefix:contra- = against|base:dict = speak',['oppose','deny'],['confirm','agree'],'Nobody dared <u>contradict</u> the report until clues proved the opposite was true.','proved the opposite was true','Muddy paws ____ your claim that you stayed inside!','con-tra-dict',['contridict','contradickt','contredict'],'Prefix contra- (a, not i) + dict.','CONTRA- (against) + DICT (speak) = speak against!'],
  ['extract',2,'to pull out or remove with effort','prefix:ex- = out|base:tract = pull',['remove','withdraw'],['insert','embed'],'With steady teeth, the healer managed to <u>extract</u> the sharp thorn from the paw.','sharp thorn from the paw','Healers ____ soothing juice from marigold petals.','ex-tract',['extrackt','ekstract','exstract'],'Prefix ex- + tract (no s, no k).','EX- (out) + TRACT (pull, like tractor) = pull out!'],
  ['incredible',2,'so amazing it is hard to believe','prefix:in- = not|base:cred = believe|suffix:-ible = able to',['unbelievable','astounding'],['ordinary','believable'],'Leaping the wide gorge in one bound was an <u>incredible</u> feat seeming impossible.','seeming impossible','StarClan appeared in an ____ blaze of silver light.','in-cred-i-ble',['incredable','increadible','incredibal'],'Root cred takes -ible.','IN- (not) + CRED (believe) + -IBLE = NOT believable!'],
  ['beneficial',2,'helpful or producing good results','base:bene = good|base:fic = make|suffix:-ial = relating to',['helpful','advantageous'],['harmful','damaging'],'Catmint is <u>beneficial</u> for greencough, helping sick cats recover quickly.','helping sick cats recover quickly','Daily word training is ____ for becoming Clan Leader.','ben-e-fi-cial',['benefishal','benificial','benefitial'],"Root bene- + -ficial (uses 'c').",'BENE (good) + FIC (make) = makes good things happen!'],
  ['malicious',2,'intending to cause harm or pain','base:mal = bad|suffix:-icious = full of',['cruel','spiteful'],['kind','benevolent'],'A <u>malicious</u> rogue set traps hoping to hurt innocent apprentices.','hoping to hurt innocent apprentices','Ignore ____ rumors that try to divide friends.','ma-li-cious',['malitious','mallisious','malishus'],'Root mal- (bad) + -icious.','MAL- means BAD/EVIL (opposite of BENE- = good)!'],
  ['chronological',2,'arranged in the order events happened','base:chron = time|base:log = word|suffix:-ical = relating to',['sequential','ordered'],['random','jumbled'],'Elders told the tale in <u>chronological</u> order, starting from birth to leadership.','starting from birth to leadership','Place the battle events in ____ sequence.','chron-o-log-i-cal',['cronological','chronologikal','chronalogical'],"Greek root chron- starts with silent 'h' (ch).",'CHRON (time) = lined up in time order!'],
  ['compose',2,'to create, write, or put parts together','prefix:com- = together|base:pos = place',['create','write'],['destroy','scatter'],'Bards <u>compose</u> songs about StarClan, putting gentle rhymes together.','putting gentle rhymes together','Take a deep breath to ____ your thoughts.','com-pose',['compoze','compoes','campose'],'Ends in -pose (silent e).','COM- (together) + POSE (place) = put parts together!'],
  ['obstruct',2,'to block a path or slow progress','prefix:ob- = against|base:struct = build',['block','hinder'],['clear','assist'],"A fallen pine did <u>obstruct</u> the tunnel, completely blocking every cat's way.","completely blocking every cat's way",'Do not ____ the camp entrance with brambles.','ob-struct',['obstruckt','obstract','ubstruct'],"Root struct (build) uses 'u' and 'ct'.",'OB- (against) + STRUCT (build) = build a block against the path!'],
  ['construct',2,'to build or put something together','prefix:con- = together|base:struct = build',['build','assemble'],['demolish','wreck'],'Apprentices learned to <u>construct</u> warm dens by weaving branches together.','weaving branches together','Beavers ____ sturdy dams across streams.','con-struct',['construckt','canstruct','constrakt'],'Prefix con- + struct.','CON- (together) + STRUCT (build) = build together!'],
  ['destruction',2,'the act of destroying or ruining something completely','prefix:de- = down|base:struct = build|suffix:-ion = result',['ruin','devastation'],['creation','construction'],'Raging floods caused terrible <u>destruction</u>, tearing weak nests and branches apart.','tearing weak nests and branches apart','Wildfire can leave wide ____ across dry pine woods.','de-struc-tion',['destrucktion','distruction','destrucsion'],'Prefix de- + struct + -ion (uses -ction).','DE- (down) + STRUCT (build) = tearing down what was built!'],
  ['attract',2,'to pull or draw interest toward something','prefix:at- = toward|base:tract = pull',['draw','lure'],['repel','drive away'],'Sweet nectar flowers <u>attract</u> buzzing bees, drawing them straight to the meadow.','drawing them straight to the meadow','Shiny pebbles often ____ curious kits.','at-tract',['atract','attrackt','attrect'],"Double 't' (ad- + tract assimilates to attract).",'AT- (toward) + TRACT (pull) = pull toward you!'],
  ['distract',2,'to pull attention away from a focus','prefix:dis- = away|base:tract = pull',['divert','sidetrack'],['focus','engage'],'Loud crows tried to <u>distract</u> the hunter, pulling her focus off the vole.','pulling her focus off the vole','Do not let chatter ____ you during reading!','dis-tract',['distrackt','destract','disstract'],"Single 's' in dis- + tract.",'DIS- (away) + TRACT (pull) = pull attention away!'],
  ['predict',2,'to say what will happen in the future','prefix:pre- = before|base:dict = say',['forecast','foresee'],['recall','remember'],'Dark clouds helped patrols <u>predict</u> rain, telling them storms were coming.','telling them storms were coming','Can you ____ how the prophecy ends?','pre-dict',['predickt','pridict','predicte'],'Prefix pre- + dict.','PRE- (before) + DICT (say) = say beforehand!'],
  ['dictate',2,'to speak aloud for someone else; command','base:dict = speak|suffix:-ate = act',['command','direct'],['obey','follow'],'The leader did <u>dictate</u> patrol routes aloud so the deputy could remember.','speak aloud ... so the deputy could remember',"Don't let fear ____ your choices.",'dic-tate',['dicktate','dictait','dectate'],'Root dict + -ate.','DICT (speak) = speak orders aloud!'],
  ['audible',2,'loud enough to be heard','base:aud = hear|suffix:-ible = able to',['hearable','clear'],['silent','inaudible'],'Her quiet purr was barely <u>audible</u>, just loud enough for the kit to hear.','just loud enough for the kit to hear',"The owl's hoot was ____ across the moor.",'au-di-ble',['audable','awdible','audibal'],'Root aud (hear) takes -ible.','AUD (hear, like audio) + -IBLE = able to be heard!'],
  ['audience',2,'a group of listeners or viewers','base:aud = hear|suffix:-ience = group',['crowd','listeners'],['performer','speaker'],'A huge <u>audience</u> of Clan cats listened silently beneath Highrock.','listened silently beneath Highrock','The elder held her ____ spellbound with stories.','au-di-ence',['audence','audiance','awdience'],"Keep 'i' before -ence: aud-i-ence.",'AUD (hear) = everyone gathered to listen!'],
  ['biography',2,"the true story of someone's life",'base:bio = life|base:graph = write|suffix:-y = state',['life story','memoir'],['fiction','fantasy'],'This scroll is a <u>biography</u> telling the true life story of Firestar.','telling the true life story of Firestar','We read a fascinating ____ of a brave leader.','bi-og-ra-phy',['biografy','biogrophy','byography'],"Greek graph uses 'ph' for /f/.",'BIO (life) + GRAPH (write) = written story of a real life!'],
  ['geography',2,"the study of Earth's land, rivers, and maps",'base:geo = earth|base:graph = write|suffix:-y = study',['map study','terrain'],['astronomy','history'],'Scouts study forest <u>geography</u>, mapping every hill, stream, and valley.','mapping every hill, stream, and valley','Knowing border ____ helps patrols avoid traps.','ge-og-ra-phy',['geografy','jeography','geogrophy'],"Starts with soft 'g' (geo-) and ends in -phy.","GEO (earth) + GRAPH (write/map) = mapping Earth's lands!"],
  ['fracture',2,'a crack or break in bone or rock','base:fract = break|suffix:-ure = result',['crack','break'],['repair','mend'],'A painful <u>fracture</u> in the rock wall split the cliff down the middle.','split the cliff down the middle','Rest helps heal a bone ____ safely.','frac-ture',['frackture','fracher','fractur'],'Uses -ct- + -ure (/chur/ sound).','FRACT = break (just like FRACTions break a whole into parts)!'],
  ['immense',2,'extremely large or vast in size','prefix:im- = not|base:mens = measure',['enormous','vast'],['tiny','miniature'],'Standing at the gorge edge, the waterfall looked <u>immense</u>, stretching impossibly huge.','stretching impossibly huge','An ____ oak with a giant trunk sheltered the entire Clan.','im-mense',['imense','immence','immanse'],"Double 'm', ends in -nse (not -nce).",'IM- (not) + MENS (measurable) = too huge to measure!'],
  ['vital',2,'absolutely necessary or full of life','base:vit = life|suffix:-al = relating to',['essential','crucial'],['trivial','useless'],'Clean water is <u>vital</u> for survival; without it, no Clan can live.','without it, no Clan can live','Gathering catmint before frost is ____.','vi-tal',['vitel','vitil','vitalle'],'Root vit (life) + -al.','VIT (life, like vitamins) = needed for life!'],
  ['trivial',2,'of very little importance or value','prefix:tri- = three|base:vi = road|suffix:-al = relating to',['minor','petty'],['vital','crucial'],'Do not argue over <u>trivial</u> matters like a single stray feather when danger looms.','like a single stray feather','Save energy for big goals, not ____ quarrels.','triv-i-al',['trivel','triveal','triviol'],'Ends in -ial.','Trivial = tiny, unimportant stuff (opposite of vital)!'],
  ['humble',2,'modest; not boastful or proud','base:hum = earth, low',['modest','meek'],['arrogant','boastful'],'Though she won the race, the <u>humble</u> apprentice quietly thanked her mentor.','quietly thanked her mentor','True leaders remain ____ even after victory.','hum-ble',['humbel','hummble','humbal'],'Consonant + le ending: -ble.','Humble = kind, modest, and never bragging!'],
  ['arrogant',2,'acting overly proud and looking down on others','prefix:ar- = to/toward|base:rog = ask|suffix:-ant = being',['boastful','haughty'],['humble','modest'],'The <u>arrogant</u> rogue bragged loudly that no warrior could ever match him.','bragged loudly that no warrior could ever match him','An ____ cat rarely listens to wise advice.','ar-ro-gant',['arogant','arrogent','arregant'],"Double 'r', ends in -gant.",'Arrogant = bragging too much (opposite of humble)!'],
  ['preserve',2,'to protect and keep safe from harm or spoiling','prefix:pre- = before|base:serv = keep',['protect','save'],['destroy','waste'],'Healers dry herbs carefully to <u>preserve</u> their healing power through winter.','keep ... through winter','Clan stories ____ the memory of brave ancestors.','pre-serve',['prezerve','priserve','presurve'],"Uses 's' for /z/ sound + silent e.",'PRE- (ahead) + SERVE (keep) = keep safe for later!'],
  ['abandon',2,'to leave behind completely with no return','base:abandon = give up',['desert','leave'],['stay','protect'],'Warriors never <u>abandon</u> an injured friend on the battlefield.','leave ... on the battlefield','We will not ____ our camp during the storm.','a-ban-don',['abbandon','abandun','abanden'],"Single 'b', ends in -don.",'Abandon = walk away and leave behind!'],
  ['capable',2,'having the ability or skill to do something','base:cap = hold/take|suffix:-able = able to',['skilled','competent'],['helpless','unable'],'Every apprentice is <u>capable</u> of becoming a great warrior with steady practice.','with steady practice','She is a ____ hunter who feeds the elders.','ca-pa-ble',['capible','capeble','capabel'],'Root cap + -able.','Capable = able to handle the task!'],
  ['reliable',2,'able to be trusted to do what is expected','base:rely = trust|suffix:-able = able to',['dependable','trustworthy'],['unreliable','careless'],'A <u>reliable</u> sentry never falls asleep while guarding the camp.','never falls asleep while guarding','Bring a ____ partner on long moor patrols.','re-li-a-ble',['relyable','relieable','reliible'],"Change 'y' in rely to 'i' before -able!",'Rely + -able = someone you can RELY on!'],

  // Tier 3: Level F (580 - 600) - 30 words
  ['vigilant',3,'keeping careful watch for danger','base:vigil = awake|suffix:-ant = being',['watchful','alert'],['careless','negligent'],'Sentries stayed <u>vigilant</u> all night, ears twitching at every rustle in the brush.','ears twitching at every rustle','A ____ warrior spots fox tracks immediately.','vig-i-lant',['vigilent','vigillant','vijilant'],"Soft 'g', single 'l', ends in -ant.",'Vigilant = wide awake and watching closely!'],
  ['resilient',3,'able to bounce back after hardship','prefix:re- = back|base:sil = leap|suffix:-ient = quality',['tough','adaptable'],['fragile','brittle'],'After floods ruined dens, the <u>resilient</u> cats rebuilt stronger within three days.','rebuilt stronger within three days','Willow branches bend in storms and stay ____.','re-sil-ient',['resiliant','rezilient','resillent'],"Single 'l', ends in -ient.",'RE- (back) + SIL (leap) = leaping right back up after tough times!'],
  ['benevolent',3,'kindhearted and wishing good for others','base:bene = good|base:vol = wish|suffix:-ent = being',['kindhearted','generous'],['malicious','cruel'],'A <u>benevolent</u> leader feeds elders and kits first before taking a single bite.','feeds elders and kits first','Guided by a ____ spirit, she healed the stranger.','be-nev-o-lent',['benevolant','benovolent','benevelent'],'Watch vowels: e - e - o - e.','BENE (good) + VOL (wish) = wishing good for everyone!'],
  ['adversary',3,'an opponent or enemy in a conflict','prefix:ad- = against|base:vers = turn|suffix:-ary = one who',['opponent','rival'],['ally','supporter'],'Facing a fierce <u>adversary</u> across the clearing, she refused to step backward.','refused to step backward','Sometimes an ____ becomes a trusted friend later.','ad-ver-sar-y',['adverseary','adversery','advisary'],'Ends in -ary (not -ery).','AD- (against) + VERS (turn) = someone turned against you!'],
  ['subterranean',3,'existing or happening underground','prefix:sub- = under|base:terr = earth|suffix:-anean = relating to',['underground','buried'],['surface','aerial'],'Tunnelers mapped a <u>subterranean</u> maze winding far beneath the sunlit heather.','far beneath the sunlit heather','Cool ____ streams flowed beneath limestone caves.','sub-ter-ra-ne-an',['subteranean','subterrainean','subterranian'],"Double 'r' (terr = earth) + -anean.",'SUB- (under) + TERR (earth, like terrain) = underground!'],
  ['synchronize',3,'to make events happen at the same time','prefix:syn- = same|base:chron = time|suffix:-ize = make',['coordinate','align'],['clash','scatter'],'Patrols planned to <u>synchronize</u> their leaps, striking at the exact same heartbeat.','striking at the exact same heartbeat','All Clans ____ Gatherings with the full moon.','syn-chro-nize',['syncronize','sinchronize','synchranize'],'Greek syn + chron (ch) + -ize.','SYN- (together) + CHRON (time) = happening at the same time!'],
  ['disintegrate',3,'to break apart into pieces or lose unity','prefix:dis- = apart|base:integr = whole|suffix:-ate = make',['crumble','collapse'],['unite','solidify'],'Without strong leadership, the alliance began to <u>disintegrate</u>, splitting into factions.','splitting into factions','Dry autumn leaves ____ into dust underfoot.','dis-in-te-grate',['desintegrate','disintigrate','disintegrat'],"Prefix dis- + integrate (keep 'e' in middle).",'DIS- (apart) + INTEGR (whole) = breaking apart from being whole!'],
  ['audacious',3,'showing willingness to take bold risks','base:aud = dare|suffix:-acious = inclined to',['daring','fearless'],['timid','cowardly'],'Rescuing a kit from a fox den was an <u>audacious</u> plan that shocked elders.','shocked elders','Only an ____ scout dares to slip past a sleeping badger.','au-da-cious',['audatious','awdacious','audashus'],'Ends in -cious (never -tious).','Audacious = super bold and daring!'],
  ['inevitable',3,'certain to happen; impossible to avoid','prefix:in- = not|prefix:e- = out|base:vit = avoid|suffix:-able = able to',['unavoidable','certain'],['avoidable','preventable'],'With zero rain all summer, drought became <u>inevitable</u>—no Clan could stop it.','no Clan could stop it',"After cold winds, winter's arrival is ____.",'in-ev-i-ta-ble',['inevitible','innevitable','ineviteble'],'Ends in -table (-able).','IN- (not) + VIT (avoid) + -ABLE = impossible to avoid!'],
  ['ambiguous',3,'unclear or having more than one meaning','prefix:ambi- = both|base:ig = lead|suffix:-ous = full of',['unclear','vague'],['explicit','definite'],'The prophecy was <u>ambiguous</u>, leaving cats arguing over two very different meanings.','two very different meanings','Give clear directions, not an ____ hint!','am-big-u-ous',['ambigous','ambigiouse','ambigeous'],"Keep 'u' before -ous: -guous.",'AMBI- (both ways) = puzzling because it could mean two things!'],
  ['persevere',3,'to keep trying steadily despite difficulty','prefix:per- = through|base:sever = earnest',['persist','endure'],['quit','surrender'],'Blinded by snow, travelers chose to <u>persevere</u>, climbing steadily until they arrived.','climbing steadily until they arrived','True warriors ____ until they reach Clan Leader!','per-se-vere',['perservere','percevere','persivere'],"No 'r' in the middle: per-se-vere.",'Persevere = never quit; push straight through!'],
  ['consequence',3,'a result or effect of an action','prefix:con- = with|base:sequ = follow|suffix:-ence = state',['result','outcome'],['cause','origin'],'Every choice has a <u>consequence</u>; crossing borders resulted in a fierce clash.','resulted in a fierce clash','Losing prey was the direct ____ of carelessness.','con-se-quence',['consequense','consiquence','consequance'],'Uses qu + -ence (not -ance).','CON- (with) + SEQU (follow) = what follows as a result!'],
  ['treacherous',3,'secretly dangerous or guilty of betrayal','base:treach = betray|suffix:-ous = full of',['hazardous','deceitful'],['loyal','safe'],'Thin ice over the gorge was <u>treacherous</u>, ready to crack without any warning.','ready to crack without any warning','A ____ ally smiles while plotting against you.','treach-er-ous',['trecherous','treachorous','treacherus'],'Spell treach- (ea) + -er + -ous.','Treacherous = tricky and secretly dangerous!'],
  ['triumph',3,'a great victory or achievement','base:triumph = victory',['victory','conquest'],['defeat','failure'],'Returning with prey for starving kits felt like a glorious <u>triumph</u>.','glorious',"Saving the forest was Firestar's greatest ____.",'tri-umph',['triumf','treiumph','triump'],"Greek/Latin 'ph' makes the /f/ sound.",'Triumph = winning a huge victory!'],
  ['ominous',3,'giving the worrying feeling bad things will happen','base:omin = omen|suffix:-ous = full of',['threatening','foreboding'],['promising','cheerful'],'Purple thunderheads cast an <u>ominous</u> shadow warning of an approaching tempest.','warning of an approaching tempest','An ____ silence fell over the dark pine woods.','om-i-nous',['omenous','omminus','ominious'],"Omen changes 'e' to 'i' before -ous.",'OMEN + -OUS = feeling like a dark warning sign!'],
  ['autonomous',3,'independent and able to govern oneself','prefix:auto- = self|base:nom = law|suffix:-ous = full of',['independent','self-ruling'],['dependent','controlled'],'Each Clan stays <u>autonomous</u>, governing its own camp without outside orders.','governing its own camp without outside orders','Young apprentices slowly grow into ____, self-ruling hunters.','au-ton-o-mous',['autonamous','autonomus','autonimous'],'Ends in -mous (single o before u).','AUTO- (self) + NOM (rules) = making your own rules!'],
  ['anonymous',3,'having an unknown or unnamed author','prefix:an- = without|base:onym = name|suffix:-ous = full of',['unnamed','unknown'],['named','famous'],'An <u>anonymous</u> messenger dropped healing herbs without revealing who sent them.','without revealing who sent them','The mysterious gift came from an ____ friend.','a-non-y-mous',['anonimous','annonymous','anonymus'],"Uses 'y' in -onym (name) + -ous.",'AN- (without) + ONYM (name) = no name attached!'],
  ['magnificent',3,'extremely impressive, grand, or beautiful','base:magn = great|base:fic = make|suffix:-ent = being',['splendid','majestic'],['ordinary','shabby'],'Silverpelt arched in a <u>magnificent</u> ribbon of stars dazzling every eye.','dazzling every eye','Highrock looked grand and ____ bathed in golden sunrise.','mag-nif-i-cent',['magnificient','magnifisent','magnifecent'],"No 'i' after c: -fi-cent.",'MAGN (great) = grand and breathtaking!'],
  ['malevolent',3,'wishing evil or harm to others','base:mal = evil|base:vol = wish|suffix:-ent = being',['evil','spiteful'],['benevolent','kind'],'A <u>malevolent</u> dark-forest spirit plotted to bring ruin to all four Clans.','plotted to bring ruin to all four Clans','Refuse to listen to ____ whispers in shadows.','ma-lev-o-lent',['malavolent','malevolant','mallevolent'],'Parallel to benevolent: mal-ev-o-lent.','MAL (bad) + VOL (wish) = wishing harm (opposite of benevolent)!'],
  ['eloquent',3,'speaking or writing clearly and persuasively','prefix:e- = out|base:loqu = speak|suffix:-ent = being',['articulate','expressive'],['inarticulate','awkward'],'The <u>eloquent</u> speaker calmed angry rivals with smooth, persuasive words.','smooth, persuasive words','Her ____ plea united every Clan at Fourtrees.','el-o-quent',['eloquant','elokwent','eloquint'],'Root loqu (speak) + -ent.','E- (out) + LOQU (speak) = speaking smoothly and powerfully!'],
  ['solitary',3,'living or being alone without companions','base:sol = alone|suffix:-ary = relating to',['lone','isolated'],['social','crowded'],'A <u>solitary</u> owl perched quietly alone on the highest dead pine.','quietly alone','Snow leopards and badgers often lead ____ lives.','sol-i-tar-y',['solitarye','soletary','solitery'],'Ends in -tary (with a, not e).','SOL (solo/alone) = all by yourself!'],
  ['gregarious',3,'enjoying the company of others; sociable','base:greg = flock|suffix:-arious = like',['sociable','outgoing'],['solitary','shy'],'Unlike lone badgers, <u>gregarious</u> Clan cats thrive together in lively groups.','thrive together in lively groups','The ____ kit made friends with every apprentice.','gre-gar-i-ous',['gregareous','grigarious','gregarius'],"Includes 'i' before -ous: -arious.",'Gregarious = loves hanging out with the whole group!'],
  ['imminent',3,'about to happen very soon','prefix:im- = on|base:min = project|suffix:-ent = being',['approaching','impending'],['distant','remote'],'Black clouds and crackling lightning signaled an <u>imminent</u> storm minutes away.','minutes away','Scouts sounded alarms when floodwaters seemed ____.','im-mi-nent',['iminent','imminant','emminent'],"Double 'm', ends in -nent.",'Imminent = happening in just minutes!'],
  ['tranquil',3,'quiet, calm, and free from disturbance','prefix:tran- = across|base:quil = quiet',['serene','peaceful'],['chaotic','noisy'],'Dawn turned the reed beds <u>tranquil</u>, hushed without a single ripple.','hushed without a single ripple','She meditated beside the ____ Moonpool.','tran-quil',['tranquill','trankwil','tranquel'],"Ends in single 'l' in US spelling.",'Tranquil = peaceful and completely calm!'],
  ['turbulent',3,'rough, stormy, and full of confusion','base:turb = swirl|suffix:-ent = being',['stormy','chaotic'],['calm','tranquil'],'Crossing the <u>turbulent</u> river was risky as wild waves crashed over rocks.','wild waves crashed over rocks','Peace returned after those ____ seasons of war.','tur-bu-lent',['turbulant','terbulent','turbullent'],'Ends in -lent.','Turbulent = bumpy and stormy (like airplane turbulence)!'],
  ['diligent',3,"hardworking and careful in one's duties",'prefix:di- = apart|base:lig = choose|suffix:-ent = being',['hardworking','dedicated'],['lazy','negligent'],'The <u>diligent</u> apprentice practiced tracking daily until she never missed a scent.','practiced tracking daily','____ study lifts your warrior power every day.','dil-i-gent',['dilligent','diligant','dilegent'],"Single 'l', middle 'i', ends in -ent.",'Diligent = putting in steady, careful hard work!'],
  ['negligent',3,'failing to take proper care; careless','prefix:neg- = not|base:lig = choose|suffix:-ent = being',['careless','inattentive'],['diligent','vigilant'],'Being <u>negligent</u> on watch duty meant forgetting to guard the camp entrance.','forgetting to guard the camp entrance','A ____ sentry puts the entire nursery at risk.','neg-li-gent',['negligant','neglegent','neglijent'],'Ends in -gent (opposite of diligent).','NEG- (not) + LIG (care/choose) = neglecting your duty!'],
  ['empathy',3,"understanding and sharing another's feelings",'prefix:em- = in|base:path = feel|suffix:-y = state',['compassion','understanding'],['cruelty','indifference'],"Showing true <u>empathy</u>, she felt her friend's sadness and sat gently beside him.","felt her friend's sadness",'Good leaders guide their Clans with ____.','em-pa-thy',['empethy','empahy','empathie'],'Greek path (feel) + y.',"EM- (in) + PATH (feeling) = stepping inside someone else's feelings!"],
  ['apathy',3,'lack of interest, feeling, or concern','prefix:a- = without|base:path = feel|suffix:-y = state',['indifference','boredom'],['enthusiasm','empathy'],'Ignoring starving kits with cold <u>apathy</u> showed zero care for the Clan.','zero care for the Clan','Fight ____ by staying curious every day.','ap-a-thy',['apethy','appathy','apathi'],'Prefix a- (without) + pathy (feeling).','A- (without) + PATH (feeling) = feeling zero concern!'],
  ['collaborate',3,'to work together on a shared goal','prefix:col- = together|base:labor = work|suffix:-ate = act',['cooperate','team up'],['compete','divide'],'All four Clans had to <u>collaborate</u>, working side by side to move fallen oaks.','working side by side','Healers ____ at the Moonpool to share cures.','col-lab-o-rate',['colaborate','collaberate','collabirate'],"Double 'l' (com- + labor = collaborate).",'COL- (together) + LABOR (work) = working together as a team!'],
];

export const SPELLING_EXTRA: ExtraSpellingTuple[] = [
  ['separate',1,'to keep apart or divide','sep-a-rate',['seperate','seperete','saparate'],"Remember 'a rat' inside sep-A-RAT-e!",'Leaders <u>seperate</u> arguing kits until they calm down.','Leaders ____ arguing kits until they calm down.'],
  ['necessary',2,'needed; essential','nec-es-sar-y',['neccessary','necesary','neccesary'],"1 Collar, 2 Socks: one 'c', two 's's!",'Extra moss is <u>neccessary</u> before snow arrives.','Extra moss is ____ before snow arrives.'],
  ['achieve',1,'to reach a goal through effort','a-chieve',['acheive','achive','achiev'],'I before E except after C: ach-ie-ve.','You can <u>acheive</u> Clan Leader rank with steady practice!','You can ____ Clan Leader rank with steady practice!'],
  ['receive',1,'to get or be given something','re-ceive',['recieve','receve','reciave'],'I before E EXCEPT after C: rec-ei-ve.','Warriors <u>recieve</u> their new names at sunset.','Warriors ____ their new names at sunset.'],
  ['believe',1,'to accept as true','be-lieve',['beleive','belive','beleave'],"Never be-LIE-ve a lie: 'lie' is inside believe!",'All Clans <u>beleive</u> StarClan watches from above.','All Clans ____ StarClan watches from above.'],
  ['disappear',1,'to vanish from sight','dis-ap-pear',['dissapear','disapear','disapeer'],"dis- + appear (one 's', two 'p's).",'Watch the footprints <u>disapear</u> in fresh snow.','Watch the footprints ____ in fresh snow.'],
  ['disappoint',2,'to fail to meet hopes','dis-ap-point',['dissapoint','disapoint','disapoynt'],"dis- + appoint (one 's', two 'p's).",'Do not <u>dissapoint</u> your mentor on patrol.','Do not ____ your mentor on patrol.'],
  ['accommodate',3,'to make room or provide for','ac-com-mo-date',['acommodate','accomodate','acomodate'],'Double C, Double M: ac-com-mo-date.','Our hollow can <u>accomodate</u> visiting elders.','Our hollow can ____ visiting elders.'],
  ['embarrass',3,'to make someone feel shy or ashamed','em-bar-rass',['embarass','embarras','imbarrass'],'Double R, Double S: em-bar-rass.','Tripping at Gatherings might <u>embarass</u> a kit.','Tripping at Gatherings might ____ a kit.'],
  ['rhythm',3,'a steady repeated pattern of beats','rhy-thm',['rythm','rhythym','rhythem'],"No standard vowels—just 'y' in r-h-y-t-h-m!",'Runners matched the <u>rythm</u> of pounding paws.','Runners matched the ____ of pounding paws.'],
  ['knowledge',2,'facts and skills learned by study','knowl-edge',['knowlege','noledge','knolledge'],"Silent 'k' + 'dge' at the end (know + ledge).",'Share herbal <u>knowlege</u> with young healers.','Share herbal ____ with young healers.'],
  ['schedule',2,'a planned timetable of events','sched-ule',['shedule','skedule','schedual'],"Starts with 'sch' and ends in -ule.",'Check the dawn patrol <u>shedule</u> first.','Check the dawn patrol ____ first.'],
  ['sincerely',2,'genuinely and honestly','sin-cere-ly',['sincerly','sinceerly','sincerelly'],"Keep silent 'e' in sincere before -ly!",'She <u>sincerly</u> apologized for crossing borders.','She ____ apologized for crossing borders.'],
  ['definitely',3,'without any doubt; certainly','def-i-nite-ly',['definately','definitly','definetely'],"Think 'finite' inside de-FINITE-ly (no 'a'!).",'ThunderClan will <u>definately</u> defend the gorge.','ThunderClan will ____ defend the gorge.'],
  ['immediately',2,'right away with no delay','im-me-di-ate-ly',['immediatly','imediately','immediatelly'],"Double 'm', keep silent 'e' before -ly.",'Run <u>immediatly</u> to fetch cobwebs!','Run ____ to fetch cobwebs!'],
  ['environment',2,'the natural surroundings around us','en-vi-ron-ment',['enviroment','enviornment','enviranment'],"Do not drop the silent 'n' before -ment: iron!",'Protect the forest <u>enviroment</u> for all.','Protect the forest ____ for all.'],
  ['government',2,'the system that leads a community','gov-ern-ment',['goverment','governmant','guvernment'],"Keep the 'n' in govern + -ment.",'Each Clan runs its own <u>goverment</u> peacefully.','Each Clan runs its own ____ peacefully.'],
  ['guarantee',3,'a firm promise or assurance','guar-an-tee',['garantee','guarentee','guarrantee'],"Starts with 'gua-' and ends in '-ee'.",'No scout can <u>garantee</u> dry weather.','No scout can ____ dry weather.'],
  ['familiar',2,'well known from past experience','fa-mil-iar',['familar','familliar','femiliar'],'Ends in -iar (like family + iar).','That pine scent felt strangely <u>familar</u>.','That pine scent felt strangely ____.'],
  ['curiosity',2,'strong desire to learn or know','cu-ri-os-i-ty',['curiousity','curiosety','curiocity'],"Drop the 'u' from curious when adding -ity!",'<u>Curiousity</u> led the kit toward the badger hole.','____ led the kit toward the badger hole.'],
  ['muscle',2,'body tissue that gives strength to move','mus-cle',['mussel','muscel','musle'],"Silent 'c' inside mus-c-le (mussel is a shellfish).",'Climbing oaks builds strong shoulder <u>muscel</u> strength.','Climbing oaks builds strong shoulder ____ strength.'],
  ['scissors',2,'a cutting tool with two blades','scis-sors',['sissors','scisors','scissers'],"Silent 'c' after 's' + double 's' + -ors.",'Twolegs left shiny <u>sissors</u> near the barn.','Twolegs left shiny ____ near the barn.'],
  ['tongue',2,'the muscular organ inside the mouth','tongue',['tounge','tung','tong'],'Ends in -gue (t-o-n-g-u-e).','She licked the thorn clean with a rough <u>tounge</u>.','She licked the thorn clean with a rough ____.'],
  ['whisper',1,'to speak very softly','whis-per',['wisper','whispir','whispar'],"Starts with 'wh-' and ends in -er.",'Shadows seemed to <u>wisper</u> secret prophecies.','Shadows seemed to ____ secret prophecies.'],
  ['wrinkle',1,'a small fold or crease','wrin-kle',['rinkle','wrinkel','wrincle'],"Silent 'w' before 'r' + -kle.","The elder's fur showed a <u>rinkle</u> near her nose.","The elder's fur showed a ____ near her nose."],
  ['autumn',2,'the season of falling leaves (Leaf-fall)','au-tumn',['autum','awtumn','autamn'],"Silent 'n' at the end: au-tum-n.",'Cool winds blow across moors in <u>autum</u>.','Cool winds blow across moors in ____.'],
  ['column',2,'a tall vertical pillar or list','col-umn',['colum','colume','columm'],"Silent 'n' at the end: col-um-n.",'A stone <u>colum</u> marked the ancient ruins.','A stone ____ marked the ancient ruins.'],
  ['courageous',2,'brave and fearless','cou-ra-geous',['couragous','curageous','courageus'],"Keep silent 'e' after 'g' before -ous!",'The <u>couragous</u> deputy stood her ground.','The ____ deputy stood her ground.'],
  ['mysterious',2,'hard to understand or explain','mys-te-ri-ous',['misterious','mystereous','mysterous'],"Greek 'y' in mys- + -erious.",'A <u>misterious</u> glow rose over the Moonpool.','A ____ glow rose over the Moonpool.'],
  ['continuous',3,'going on without stopping','con-tin-u-ous',['continous','continueous','continnuous'],"Drop silent 'e' from continue, keep 'u' + -ous.",'<u>Continous</u> rain flooded the riverbanks.','____ rain flooded the riverbanks.'],
  ['stationary',3,'standing still; not moving','sta-tion-ary',['stationery','statonary','stationari'],"'-ary' = stAnding still; '-ery' = papEr!",'Wait <u>stationery</u> behind the mossy boulder.','Wait ____ behind the mossy boulder.'],
  ['principal',2,'main, most important; or school head','prin-ci-pal',['principle','princapal','prinsipal'],'Principal = main/leader (pal); Principle = rule!','Our <u>principle</u> goal is defending the Clan.','Our ____ goal is defending the Clan.'],
  ['whether',1,'expressing a choice between alternatives','wheth-er',['weather','wheather','wether'],"'Wh-ether' introduces choices; 'weather' is rain/sun.",'Decide <u>weather</u> to hunt high or low today.','Decide ____ to hunt high or low today.'],
  ['thorough',3,'complete and attentive to every detail','thor-ough',['thorow','thurough','thorogh'],'Thor-ough (2 syllables = complete); through (1 syllable).','Do a <u>thorow</u> check of the border fence.','Do a ____ check of the border fence.'],
  ['desert',1,'a dry sandy land; or to abandon','des-ert',['dessert','dezert','desart'],"1 's' = dry sand; 2 's's = sweet deSSert!",'Do not <u>dessert</u> your patrolmates in trouble.','Do not ____ your patrolmates in trouble.'],
  ['aloud',1,'spoken out loud so others can hear','a-loud',['allowed','alowd','alloud'],'Aloud = out loud; Allowed = permitted.','Read the StarClan scroll <u>allowed</u> to the kits.','Read the StarClan scroll ____ to the kits.'],
  ['neighbor',1,'someone living right next door','neigh-bor',['nieghbor','neybor','neighber'],"'ei' sounds like long A in n-eigh-bor.",'RiverClan is our closest <u>nieghbor</u>.','RiverClan is our closest ____.'],
  ['weight',1,'how heavy something is','weight',['wieght','waight','wate'],"'ei' sounds like long A in w-eigh-t.",'Thick snow bent pine branches with its <u>wieght</u>.','Thick snow bent pine branches with its ____.'],
  ['height',2,'how tall something is','height',['hight','heigth','hieght'],'Exception: h-e-i-g-h-t (ends in -ght, not -th).','Highrock rose to an impressive <u>hieght</u>.','Highrock rose to an impressive ____.'],
  ['weird',1,'strange or unusual','weird',['wierd','weerd','weard'],'Exception to i-before-e: WE-ird!','A <u>wierd</u> green light flickered in the sky.','A ____ green light flickered in the sky.'],
  ['foreign',2,'from another country or faraway place','for-eign',['foriegn','forein','forign'],"Silent 'g' + 'ei': for-eign.",'The traveler brought <u>foriegn</u> scents.','The traveler brought ____ scents.'],
  ['ancient',2,'very old; from long ago','an-cient',['ancent','anshient','anceint'],'Uses -cient (/shent/ sound).','Elders guarded <u>ancent</u> oak hollows.','Elders guarded ____ oak hollows.'],
  ['efficient',3,'working quickly without wasting effort','ef-fi-cient',['eficient','effishent','efficeint'],"Double 'f', ends in -cient.",'A well-planned patrol is far more <u>eficient</u>.','A well-planned patrol is far more ____.'],
  ['conscience',3,'inner sense of right and wrong','con-science',['consience','conscence','conshience'],'Think con + SCIENCE!','Her warrior <u>consience</u> told her to tell the truth.','Her warrior ____ told her to tell the truth.'],
  ['occasion',3,'a special event or time','oc-ca-sion',['ocassion','occassion','ocasion'],"Double 'c', single 's': oc-ca-sion.",'The Gathering is a joyful <u>ocassion</u>.','The Gathering is a joyful ____.'],
  ['privilege',3,'a special right or honor','priv-i-lege',['priviledge','privelege','privelige'],"No 'd' before 'g' in priv-i-lege!",'Joining the Dawn Patrol was a great <u>priviledge</u>.','Joining the Dawn Patrol was a great ____.'],
  ['pronunciation',3,'the way a word is spoken','pro-nun-ci-a-tion',['pronounciation','pronunciasion','pronunseation'],"Pronounce drops the 'o' in pro-NUN-ciation!",'Practice careful <u>pronounciation</u> of roots.','Practice careful ____ of roots.'],
  ['occurrence',3,'an event or incident that happens','oc-cur-rence',['occurence','occurance','ocurance'],"Double 'c', double 'r', ends in -ence.",'Flooding was a rare <u>occurence</u> on high moors.','Flooding was a rare ____ on high moors.'],
  ['interrupt',2,'to stop someone while they speak or act','in-ter-rupt',['interupt','interuppt','interrupte'],"inter- + rupt (double 'r': inter-rupt).","Never <u>interupt</u> an elder's story.","Never ____ an elder's story."],
  ['parallel',2,'lines running side by side without touching','par-al-lel',['paralel','parrallel','parralel'],"Double 'l' in the middle, single 'l' at the end!",'Two <u>paralel</u> streams bordered the pine woods.','Two ____ streams bordered the pine woods.'],
  ['vacuum',2,'an empty space with no air','vac-u-um',['vacum','vaccuum','vacume'],"Single 'c', double 'u': vac-u-um.",'Starlight shone across the silent <u>vacum</u> of night.','Starlight shone across the silent ____ of night.'],
  ['succeed',1,'to achieve a desired goal','suc-ceed',['suceed','succede','sukceed'],"Double 'c', double 'e': suc-ceed.",'Practice daily and you will <u>suceed</u>!','Practice daily and you will ____!'],
  ['proceed',2,'to move forward or continue','pro-ceed',['procede','proseed','procead'],'One of the -ceed trio: pro-ceed.',"Wait for the deputy's signal to <u>procede</u>.","Wait for the deputy's signal to ____."],
  ['recognize',2,'to know someone or something seen before','rec-og-nize',['reconize','recagnize','recognyze'],"Keep the 'g' in rec-OG-nize!",'Did you <u>reconize</u> that scent by the stream?','Did you ____ that scent by the stream?'],
  ['library',1,'a place where books and records are kept','li-brar-y',['libary','liberry','librery'],"Pronounce both 'r's: li-BRAR-y.",'The StarClan Codex is our warrior <u>libary</u>.','The StarClan Codex is our warrior ____.'],
  ['February',1,'the second month of the year','Feb-ru-ar-y',['Febuary','Febrary','Februery'],"Keep the first 'r': Feb-ru-ary!",'Cold snowstorms often strike in <u>Febuary</u>.','Cold snowstorms often strike in ____.'],
  ['Wednesday',1,'the day between Tuesday and Thursday','Wednes-day',['Wensday','Wedensday','Wednsday'],"Wed-nes-day (silent 'd' and 'e').",'The next Gathering falls on <u>Wensday</u> night.','The next Gathering falls on ____ night.'],
  ['island',1,'a piece of land surrounded by water','is-land',['iland','islend','eyeland'],"Silent 's' in is-land (an isle of land).",'Fourtrees sits far from the river <u>iland</u>.','Fourtrees sits far from the river ____.'],
  ['captain',1,'the leader of a ship or team','cap-tain',['captin','capten','captian'],'Ends in -tain (like mountain, fountain).','A brave <u>captin</u> guides the team safely.','A brave ____ guides the team safely.'],
  ['pleasant',1,'giving a happy, enjoyable feeling','pleas-ant',['plesant','pleasent','pleazant'],"'ea' + single 's' + -ant.",'A <u>plesant</u> breeze cooled the warm clearing.','A ____ breeze cooled the warm clearing.'],
];

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseMorphs(str: string): WordPart[] {
  return str.split('|').map((item) => {
    const [role, text] = item.split(':');
    return { role, text };
  });
}

const SEMANTIC_CLUSTERS: string[][] = [
  ['serene', 'tranquil', 'peaceful', 'calm', 'magnificent'],
  ['immense', 'enormous', 'vast', 'magnificent', 'splendid', 'majestic'],
  ['foresee', 'predict', 'prediction', 'forecast'],
  ['competent', 'capable', 'reliable', 'diligent', 'vigilant', 'cautious', 'autonomous', 'resilient'],
  ['hinder', 'obstruct', 'contradict', 'interfere', 'oppose', 'block'],
  ['solitary', 'secluded', 'isolated', 'crowded', 'social', 'gregarious'],
  ['dominate', 'submit', 'resist', 'control', 'dictate'],
  ['transformation', 'sameness', 'permanent', 'temporary'],
  ['negligent', 'reluctant', 'careless', 'apathy'],
  ['audacious', 'eager', 'heroic', 'resilient', 'persevere'],
  ['malicious', 'malevolent', 'treacherous', 'ominous', 'peril', 'despise'],
  ['benevolent', 'cordial', 'empathy', 'humble', 'assistance'],
  ['construct', 'compose', 'preserve', 'maintain'],
  ['destruction', 'calamity', 'rupture', 'fracture', 'disintegrate', 'abandon'],
  ['turbulent', 'frantic', 'stormy', 'chaotic'],
  ['distant', 'adjacent', 'imminent', 'preceding'],
];

const NO_TRUE_ANTONYM_WORDS = new Set(['geography', 'biography', 'audience']);

function conflictsWith(wordA: string, wordB: string): boolean {
  const a = wordA.toLowerCase();
  const b = wordB.toLowerCase();
  if (a === b) return true;
  return SEMANTIC_CLUSTERS.some((group) => group.includes(a) && group.includes(b));
}

function buildBanks(): { vocabBank: VocabQuestion[]; spellBank: SpellQuestion[] } {
  const vocabBank: VocabQuestion[] = [...BASELINE_90];
  const spellBank: SpellQuestion[] = [];

  const parsed = IREADY_WORDS.map((r) => ({
    word: r[0],
    tier: r[1],
    def: r[2],
    parts: parseMorphs(r[3]),
    syns: r[4],
    ants: r[5],
    sentence: r[6],
    clueWords: r[7],
    cloze: r[8],
    syl: r[9],
    mis: r[10],
    rule: r[11],
    trick: r[12],
  }));

  const modes: SpellMode[] = ['sp-mc', 'sp-type', 'sp-tiles', 'sp-fix'];

  parsed.forEach((w, idx) => {
    const len = parsed.length;

    // Pick 3 semantically non-conflicting other entries deterministically
    const safeOthers: typeof parsed = [];
    for (let step = 1; step < len && safeOthers.length < 3; step++) {
      const candidate = parsed[(idx + step * 13) % len];
      if (
        candidate.word !== w.word &&
        !conflictsWith(w.word, candidate.word) &&
        !safeOthers.some((s) => s.word === candidate.word)
      ) {
        safeOthers.push(candidate);
      }
    }
    const otherDefs = safeOthers.map((o) => o.def);
    const otherWords = safeOthers.map((o) => o.word);

    // Pick a clean, semantically unrelated 3rd distractor for Synonym questions
    const forbiddenSyn = new Set(
      [w.word, ...w.syns, ...w.ants].map((s) => s.toLowerCase())
    );
    let synDistractor3 = otherWords[0];
    for (let step = 1; step < len; step++) {
      const candEntry = parsed[(idx + step * 7) % len];
      const cand = candEntry.syns[0];
      if (
        !forbiddenSyn.has(cand.toLowerCase()) &&
        !conflictsWith(w.word, candEntry.word) &&
        !conflictsWith(w.word, cand) &&
        !conflictsWith(w.syns[0], cand)
      ) {
        synDistractor3 = cand;
        break;
      }
    }

    // Pick a clean, semantically unrelated 3rd distractor for Antonym questions
    const forbiddenAnt = new Set(
      [w.word, ...w.syns, ...w.ants].map((s) => s.toLowerCase())
    );
    let antDistractor3 = otherWords[1];
    for (let step = 1; step < len; step++) {
      const candEntry = parsed[(idx + step * 11) % len];
      const cand = candEntry.ants[0];
      if (
        !forbiddenAnt.has(cand.toLowerCase()) &&
        !conflictsWith(w.word, candEntry.word) &&
        !conflictsWith(w.word, cand) &&
        !conflictsWith(w.ants[0], cand)
      ) {
        antDistractor3 = cand;
        break;
      }
    }

    // 1. Context Clues Meaning
    vocabBank.push({
      id: `v_ctx_${w.word}`,
      tier: w.tier,
      cat: 'context',
      skill: 'Context Clues',
      prompt: `What does the word <u>${w.word}</u> mean in this sentence?`,
      sentence: w.sentence,
      correctAnswer: w.def,
      wordDef: w.def,
      distractors: otherDefs,
      parts: w.parts,
      clueWords: w.clueWords,
      trapNote: `Look at the clue words "${w.clueWords}"—only "${w.def}" fits the scene!`,
      swapSentence: w.cloze.replace('____', `<span>${w.def}</span>`),
      trick: w.trick,
    });

    // 2. Context Synonym
    vocabBank.push({
      id: `v_syn_${w.word}`,
      tier: w.tier,
      cat: 'synant',
      skill: 'Context Synonym',
      prompt: `Which word is a SYNONYM for <u>${w.word}</u>?`,
      sentence: w.sentence,
      correctAnswer: w.syns[0],
      wordDef: w.def,
      distractors: [w.ants[0], w.ants[1], synDistractor3],
      parts: w.parts,
      clueWords: w.clueWords,
      trapNote: `Watch out! "${w.ants[0]}" is the OPPOSITE (antonym). We want a SYNONYM (same meaning)!`,
      swapSentence: w.cloze.replace('____', `<span>${w.syns[0]}</span>`),
      trick: `${w.word.toUpperCase()} = ${w.syns[0].toUpperCase()} (${w.def})!`,
    });

    // 3. Context Antonym (only for words with genuine opposites)
    if (!NO_TRUE_ANTONYM_WORDS.has(w.word)) {
      vocabBank.push({
        id: `v_ant_${w.word}`,
        tier: w.tier,
        cat: 'synant',
        skill: 'Context Antonym',
        prompt: `Which word is an ANTONYM for <u>${w.word}</u>?`,
        sentence: w.sentence,
        correctAnswer: w.ants[0],
        wordDef: w.def,
        distractors: [w.syns[0], w.syns[1], antDistractor3],
        parts: w.parts,
        clueWords: w.clueWords,
        trapNote: `"${w.syns[0]}" means the SAME as ${w.word}. We need the OPPOSITE!`,
        swapSentence: `Instead of ${w.word}, the opposite would be <span>${w.ants[0]}</span>.`,
        trick: `ANTONYM = OPPOSITE. Opposite of ${w.word} is ${w.ants[0].toUpperCase()}!`,
      });
    }

    // 4. Precise Cloze
    vocabBank.push({
      id: `v_clz_${w.word}`,
      tier: w.tier,
      cat: 'context',
      skill: 'Word Choice',
      prompt: 'Which vocabulary word BEST completes the sentence?',
      sentence: w.cloze.replace('____', '<u>____</u>'),
      correctAnswer: w.word,
      wordDef: w.def,
      distractors: otherWords,
      parts: w.parts,
      clueWords: w.clueWords,
      trapNote: `Plug your choice back into the blank to see if it means "${w.def}".`,
      swapSentence: w.cloze.replace('____', `<span>${w.word}</span>`),
      trick: w.trick,
    });

    // 5. Roots & Affixes (for multi-morpheme words)
    if (w.parts.length >= 2) {
      vocabBank.push({
        id: `v_rt_${w.word}`,
        tier: w.tier,
        cat: 'roots',
        skill: 'Roots & Affixes',
        prompt: `Using its word parts, what does <u>${w.word}</u> mean?`,
        sentence: `Word Parts: ${w.parts.map((p) => `<strong>${p.text}</strong>`).join(' &nbsp;+&nbsp; ')}`,
        correctAnswer: w.def,
        wordDef: w.def,
        distractors: otherDefs,
        parts: w.parts,
        trapNote: 'Put every puzzle piece together from left to right!',
        swapSentence: w.cloze.replace('____', `<span>${w.def}</span>`),
        trick: w.trick,
      });
    }

    // Spelling entries from IREADY_WORDS (4 modes each = 400)
    const displayMis = w.cloze.startsWith('____')
      ? w.mis[0][0].toUpperCase() + w.mis[0].slice(1)
      : w.mis[0];
    const misSentence = w.cloze.replace('____', `<u>${displayMis}</u>`);
    modes.forEach((spMode) => {
      spellBank.push({
        id: `${spMode}_${w.word}`,
        mode: spMode,
        tier: w.tier,
        word: w.word,
        def: w.def,
        syl: w.syl,
        mis: w.mis,
        rule: w.rule,
        cloze: w.cloze,
        misSentence,
      });
    });
  });

  // Spelling entries from SPELLING_EXTRA (4 modes each = 240)
  SPELLING_EXTRA.forEach((r) => {
    const [word, tier, def, syl, mis, rule, misSentence, cloze] = r;
    modes.forEach((spMode) => {
      spellBank.push({
        id: `${spMode}_${word}`,
        mode: spMode,
        tier,
        word,
        def,
        syl,
        mis,
        rule,
        cloze,
        misSentence,
      });
    });
  });

  return { vocabBank, spellBank };
}

const compiled = buildBanks();
export const VOCAB_BANK: VocabQuestion[] = compiled.vocabBank;
export const SPELL_BANK: SpellQuestion[] = compiled.spellBank;
export const TOTAL_UNIQUE_POOL: number = VOCAB_BANK.length + SPELL_BANK.length;
