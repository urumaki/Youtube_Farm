// Job requests from comments ("can I work at the tavern?"). The comment text is read once for these
// keywords and then discarded; only the resulting job ids are kept. A job the kingdom has not unlocked
// yet makes the villager an apprentice, promoted when the tier is reached.
import { TIERS, JOBS, MERGED, tiersReached, mergedJob } from './tiers.js';
import { RIDDLES } from './riddles.js';
import { rankOf } from './levels.js';

// [regex, job] — matched anywhere in the comment (English and Italian); order of appearance in the
// comment decides preference, so "commander, or else a fletcher" tries the commander first
// (more words added 2026-10-23 from the comments of 2026-10-22: typos, weaponsmith, pub, harbour, herbalist...)
const KEYWORDS = [
  [/tool\s*smith|\btools?\b|attrezz|utensil/, 'blacksmith'], // jobs folded together: MERGED in tiers.js
  [/black\s*smith|\bsmith\b|\bforge\b|\banvil|fabbro|weapon\s*(smith|maker)|armou?r(er|smith)|armaiol|(metal|gold|silver|steel|copper|lock)\s*smith|\bsmithy|\bsmithing/, 'blacksmith'],
  [/\bbrew|\bmead\b|\bale\b|(?<!free\s)\bbeer|\bbirr|idromele|winery|wine\s*maker|vintner|moonshine/, 'brewer'],
  [/tavern|\binn\b|innkeeper|bar\s*keep|bartender|taverna|\boste\b|\bpub\b/, 'innkeeper'],
  // owner 2026-12-14: the mercenary is a job of its own (before, a guard): a sellsword, a sword for hire, a soldier of fortune
  [/mercenar|\bsell\s*-?\s*swords?\b|\bswords?\s*(for|to)\s*hire|\bhired?\s*(sword|blade)s?\b|soldiers?\s*of\s*fortune|\bventurier|\bcondottier|\blandsknecht/, 'mercenary'],
  // owner 2026-12-19: the Explorer, by request (src/sim/explore.js; asked for before 2027-01-02 it asks for nothing): an explorer, a
  // pathfinder, a trailblazer, an adventurer, a cartographer, a map maker; "explore the map" is no job, and a scout is still a guard
  [/\bexplorers?\b|\bpathfinder|\btrail\s*-?\s*blazer|\badventurer|\bcartograph|\bmap\s*-?\s*makers?\b|esploratore|esploratrice|cartograf/, 'explorer'],
  [/warrior|\bfighter|\bsword|\bwarlord|guerrier|combattent|spadaccin/, 'guard'],
  [/\bbeggar|\bbegger|\bdrunk|\bdrink|sit all day|mendicant|ubriac|homeless|senza\s*tetto|vagabond|\btramp\b|\bhobo/, 'beggar'],
  [/weirdo|\bweird\b|\bfool\b|\bdumb\s+(person|guy|man|one|villager)\b|crazy(?!\s+(begg|drunk|hobo|tramp))|lunatic|\bscemo|\bmatto|\bidiot|nitwit/, 'jester'],
  [/jester|\bjoker\b|\bclown|juggl|giullare|buffone/, 'jester'], // (owner 2026-12-23: "a joker inside your castle")
  // owner 2026-11-15: an archer (bowman, crossbowman, arciere) is a guard who always carries a bow (the token 'archer':
  // simulate.js makes a guard and sets names[id].bow); the fletcher makes bows and arrows
  // (owner 2026-12-04: "a sharpshooter", a marksman)
  // (owner 2026-12-08: "a guard with a bow", a warrior or a soldier who carries one)
  [/\barcher|\b(cross|long)?\s*bow\s*m[ae]n\b|arcier[ei]|balestrier|sharp\s*-?\s*shooter|marksm[ae]n|\b(guard|warrior|soldier|fighter)s?\s+(with|who\s+(has|have|carries|carry|uses|use))\s+(a\s+|an\s+|the\s+|my\s+|his\s+|her\s+)?((cross|long)\s*)?bows?\b/, 'archer'],
  // (owner 2026-12-14: one's own bow is no request, "upgrade my armor and bow" asked for the fletcher)
  [/fletcher|\barrow|\bbowyer|(?<!\b(my|his|her|our|their|your)\s+(\w+\s+(and|&)\s+)?)\bbow\b(?!\s+(to|before|down|my|our|your|m[ae]n)\b)|crossbow(?!\s*m[ae]n)|long\s*bow(?!\s*m[ae]n)|frecce/, 'fletcher'],
  // owner 2026-10-28: a Knight, a Cavalier and the Captain of the Guard are only won at the tournaments, so asking makes a guard
  // (2026-10-29: "teutonic Kinght", "kight", "the king's night", paladin, "chief of war", men-at-arms, a defender of the city;
  // "sir" alone is how people speak to the king, "an army engineer" asks for the engineer; owner 2026-12-01: one's own army,
  // "our little army", is no request to join the guard)
  [/\bknight|\bkinght|\bknigth|\bknigt\b|\bkight\b|king'?s\s+night|\bbe a night\b|\bpaladin|chief of war|war\s*chief|\b(a|be|become)\s+sir\b|men[\s-]+at[\s-]+arms|man[\s-]+at[\s-]+arms|\bmilitary(?!\s*engineer)|\bdefender|protect the (kingdom|city|town|realm)|\bretinue|cavaliere|commander|(?<!\bin\s)\bgeneral\b(?!\s+(store|idea|rule|public))|(?<!\brebels?\s)(?<!\b(my|our)\s+([\w-]+\s+){0,3})\barmy(?!\s*engineer)|(?<!(boat|ship|sea)\s?)captain(?!\s+of\s+(a|the)\s+(\w+\s+)?(ship|boat|vessel))|\bofficer|\bufficiale|lieutenant|\bcavalry|\bcalvary|crusa+i?der|crociat|\bjoust|giostr|hus+[sz]+ar|huzz?air|ussar/, 'guard'],
  // (2026-11-04: the jailer keeps the Dungeon, he is a guard)
  // (2026-11-07: "I wish to fight, instead of begging for booze")
  [/\b(want|wish|like|ready|here|eager)\s+to\s+fight\b(?!\s+(the|a|an|that|this|him|her|them|with|against|some|every|his|my|your)\b)/, 'guard'],
  [/\bguard|towns?guard|\bjail[eo]r|\bgaoler|turnkey|dungeon\s*(keeper|master|guard)|carcerier|secondin|\b(flag|standard|banner)\s*(bearer|holder)|watchman|soldier|\bsol+[ie]+d[ie]*e?r|soilder|\bsolder\b|guardia|soldato|\bg+a+u+r+d|\bgard\b|\bgarde\b|\bgurds?\b|\bscout|police|polizi|sergea?nt|sarg[ea]nt|militi?a\b|\bsentry|sentinel/, 'guard'],
  // (owner 2026-11-17, from the comments of 2026-11-15/16: "garde", "gurd", "milita" are guards too)
  // owner 2026-11-04: a church named as a place ("nailing a paper on the church doors") asks for nothing
  [/(?<!\b(on|at|to|into|near|outside|inside|of|for)\s+(the\s+|a\s+|our\s+|my\s+|your\s+)?)(chapel|church|cathedral|cappella|chiesa)/, 'stonemason'],
  [/stone\s*mason|\bmason|\bstone|scalpellin|muratore|architect|architett|city\s*planner/, 'stonemason'],
  // owner 2026-11-25: "craftsman" ("this tournament of craftsmen!") is the token 'craftsman': the carpenter for anyone who is
  // not a craftsman yet, no change for one who is (a blacksmith keeps the forge; simulate.js)
  [/craftsman|craftsmen|craftm[ae]n|artisan|artigian/, 'craftsman'],
  [/carpenter|\bbuilder|falegname|carpentiere|wood\s*worker|\bcarvers?\b|shipwright|ship\s*builder|furniture\s*maker|\bjoiner|cabinet\s*maker/, 'carpenter'],
  [/\b(arch)?bishop|vescovo/, 'bishop'],
  [/\bpriest|\bpreist|\bclerics?\b|\bclergy|\bmonk|\bfriar|monaster|monastic|\bdeacon|\bnun\b|religious figure|prete|frate|monaco/, 'priest'],
  [/\bbaker|\bbakler|\bbread|\bbake|fornaio|\bpane\b/, 'baker'],
  [/\bmill(er)?\b|mugnaio|mulino/, 'miller'],
  [/fisher|\bfish|pescator|\bpesca|harbou?r|\bdocks?\b|\bporto\b/, 'fisherman'],
  [/wood\s*cutt?er|lumber|\baxe\b|\bwood\b|taglialegna|boscaiolo/, 'woodcutter'],
  // (owner 2026-11-09: "the bandits destroyed my farm, I join the militia" kept a farmer farming: one's own farm is no request)
  // (owner 2026-11-17: nor is helping a friend with his crops, which made a guard a farmer)
  [/(?<!\b(my|our|his|her|their)\s)\bfarm(?!ing tools?)|(?<!\b(my|our|his|her|their)\s)\bcrops?\b|contadin|agricolt/, 'farmer'],
  [/\bpeasant|bracciant|\bcitizen|cittadin|commoner|gardener|grounds?\s*keeper|groudnskeeper|giardinier|labou?rer/, 'peasant'],
  [/merchant|\btrader|\bshop|mercante|negozi|head of trade|(?<!ministry of )\btrade\b(?!\s+(and|deals?|relations?|routes?|agreements?|alliances?|partners?))|(?<!news\s?paper\s)\bseller|\bvendor|venditor|grocer|store\s*man+a?ger|shop\s*keeper/, 'merchant'],
  // owner 2026-11-01: the sailor is a job of its own (before, a fisherman)
  [/\bsailor|\bseaman|\bseamen|\bdeck\s*hand|\bpirate|captain of (a|the) (\w+ )?(ship|boat|vessel)|\b(sea|boat|ship)\s*captain|ship'?s captain|marinaio|pirata/, 'sailor'],
  [/\bbard\b|\bsing(s|er|ers|ing)?\b|\bmusic|\blute|bardo|cantante/, 'bard'],
  // owner 2026-11-15: the kingdom's one Physicist (tiers.js `only`; anyone else asking for it gets no job from it)
  [/physicist|\bphysics\b/, 'physicist'],
  // (owner 2026-12-23: a researcher)
  [/scholar|\bresearcher|ricercat(ore|rice)|\bscribe|studioso|scientist|academic|scienziat|inventor|professor|professore/, 'scholar'],
  // owner 2026-10-30: the librarian is a job of its own (before, a scholar)
  [/librar|bibliotecari|keeper of (the )?books/, 'librarian'],
  [/doctor|healer|physician|medico|guaritore|\bmedic\b|pediatric|clinic/, 'physician'],
  [/apothecar|\bapo\w*th\w*ry|alchemist|alchimista|\bchemist|\bchimico|speziale|farmacist|\bremed|rimedi|herbalist|erborist/, 'apothecary'], // medieval only: no wizards (owner)
  // running the town was the reeve's job (the council, politics, the law); owner 2026-10-23: the tax collector's now
  [/\breeve\b|\bcouncil\b|administrat|(?<!\bno\s)politic|\bofficial\b|steward|\bclerk/, 'taxcollector'],
  // owner 2026-11-14: the court's jobs (the law was the tax collector's before)
  [/\bbailiff|usciere|ufficiale giudiziario|court\s*(guard|officer)/, 'bailiff'],
  [/\bjudge\b|\bjudges\b|magistrat|giudice|justiciar|\blawman|lawyer|attorney|prosecutor|avvocat/, 'judge'],
  // jobs folded into another (owner 2026-10-23): the weaver into the tailor, the chronicler into the scholar, the admiral into the sailor
  [/\bweaver|\bweav(e|ing)\b|\bloom\b|tessitor|telaio/, 'tailor'],
  [/chronicler|historian|(?<!\b(in|into|of|make|made|makes)\s)\bhistory\b|cronista|\bstorico/, 'scholar'],
  [/\badmiral|ammiraglio/, 'sailor'],
  // new jobs asked for in the comments of 2026-10-22 (owner 2026-10-23, by request only)
  [/hunter|\bhunt(ing)?\b|\bga[mn]e\s*(warden|keeper)|cacciator|\bcaccia\b/, 'hunter'],
  [/butcher|slaughter|macellai|\bmeat\b/, 'butcher'],
  [/engineer|egineer|enginn?e+r|mechanic|ingegner|\bsiege\s*-?\s*(engine|weapon|machine|tower|master|maker|builder|craft|equipment|expert|specialist)|trebuchet|catapult/, 'engineer'],
  [/shep+h?[ae]rd|\bsheep|\bherd(ing)?\s+(the\s+)?(pigs?|swine|ducks?|geese|goats?|cows?|cattle)|swine\s*herd|goat\s*herd|cow\s*herd|rancher|(?<!\bthe\s)\bgoats?\b|\bbarn\b|livestock|raise animals|\bpastore|pecor|allevator/, 'shepherd'],
  [/\btanner|leather\s*worker|tannery|concia|cuoio/, 'tanner'],
  // no noble titles as jobs (owner): a lord or a landlord collects the taxes. "My lord", "my noble lord" and "signore" alone
  // are how people speak to the king, not a request (2026-10-29: "Hello my Lord, may I be a guard" made a tax collector)
  // (owner 2026-12-22: one's own taxes, or taxes paid and raised, are no request: a guard who said he pays his was made a tax collector)
  // owner 2026-12-24: the tax collector is now the Banker (tiers.js): those who ask for the bank or for its gold (before, a merchant) too
  [/\bbanker|banchier|\bbank\s*(owner|keeper|manager|teller|clerk)|\bowner\s+of\s+(the|a)\s+(\w+\s+)?bank\b|money\s*(changer|lender)|tax\s*collector|\btaxman\b|(?<!\b(my|pay|pays|paid|paying|for\s+the|raise|raises|raised|raising|lower|lowers|lowering|owe|owes|dodge|evade)\s+((my|the|our|your|his|her|their|all|more|some|any)\s+){0,2})\btax(es)?\b|esattore|gabellier|\btasse\b|\b(a|an|be|become)\s+(lord|noble(man|woman)?)\b|\bnoble(man|woman)\b|landlord|\bduke|\bbaron|\b(un|essere|diventare)\s+(nobile|signore)\b/, 'taxcollector'],
  [/tailor|seamstress|dressmaker|\bsew|sarto|sarta|\bcucir/, 'tailor'],
  [/\bpotter|pottery|\bclay\b|vasaio|ceramic|argilla/, 'potter'],
  [/cobbler|shoe\s*maker|\bshoes?\b|calzolai|scarpe/, 'cobbler'],
  [/\bcooper\b|barrel\s*maker|bottaio/, 'cooper'],
  [/bee\s*keeper|\bbees?\b|(?<!\bof\s)\bhoney\b|apicolt|\bmiele\b/, 'beekeeper'],
  [/bell\s*(founder|maker)|fonditore|campanar/, 'bellfounder'],
  [/clock\s*maker|\bclocks?\b|watch\s*maker|orologi/, 'clockmaker'],
  [/rat\s*catcher|\brats?\b|acchiappatopi|\btopi\b|\bratti\b/, 'ratcatcher'],
  // owner 2026-11-13: the street sweeper ("sweep the streets", "street sweeper"), read before the chimney sweep
  [/(street|road|town|city)\s*(sweep|clean)|\bsweep(ing|s)?\s+(the\s+)?(streets?|roads?|square)|clean\s+(the\s+)?(streets?|roads?)|spazzin|netturbin/, 'sweeper'],
  [/chimney\s*sweep|(?<!(street|road|town|city)\s)\bsweep(?!(ing|s)?\s+(the\s+)?(streets?|roads?|square))|spazzacamin/, 'chimneysweep'],
  [/falcon|\bhawk|falconier|\bfalco\b/, 'falconer'],
  [/\bcook(?!ed\b)|\bchef\b|\bcuoc[oa]|\bkitchen|\bcucina\b/, 'cook'],
  [/\bmayor|sindaco/, 'taxcollector'],
  [/executioner|headsman|\bboia\b|carnefice|giustiziere/, 'executioner'],
  [/town\s*crier|\bcrier\b|town\s*speaker|\bherald|banditore|araldo|doomsayer|announcer|annunciator|news\s*(paper|boy|seller)|giornal/, 'crier'],
  // owner 2026-11-13: the town's messenger (before, the crier), the one Diplomat (the spy removed 2026-12-04) (tiers.js `only`; anyone else: no job)
  [/mess[ae]?n?ger|\bcourier|messaggero|\bpostman|mail\s*(man|carrier)|letter\s*(carrier|bearer)|corriere/, 'messenger'],
  [/diplomat|ambassador|\bembassy|\benvoy|emissary|ambasciat/, 'diplomat'],
  // new jobs asked for in the comments up to 2026-10-25 (owner 2026-10-25, by request only)
  [/teacher|\btutor|school\s*master|insegnant|\bmaestr[oa]\b/, 'teacher'],
  [/philosoph|\bthinker|filosof/, 'philosopher'],
  // the medieval surgeon was the barber (2026-10-29: "sawbone", "a surgeon")
  [/\bbarber|barbiere|hair\s*(cutter|dresser)|saw\s*bone|surgeon|chirurg/, 'barber'],
  [/astronom|astrolog|stargaz|star\s*gaz/, 'astronomer'],
  [/stable\s*(hand|boy|keeper|master|man|worker)|\bstables\b|ostler|stallier|\bscuderi|horse\s*(keeper|tender|groom|trainer|breaker|whisperer)|(takes?|taking|look(s|ing)?|care)\s+(care\s+of|after|for)\s+(the\s+)?horses|tend(s|ing)?\s+(to\s+)?(the\s+)?horses|carriage|coach\s*(man|driver)|wagon\s*(driver|master)|\bwagoner|cocchier|carrettier/, 'stablehand'],
  [/advis[eo]r|counsell?or|council+or|consiglier/, 'adviser'],
  // owner 2026-10-29, from "a minor in the cave" and "I be mining" ("mine" alone is the word for mine, not a request;
  // 2026-11-04: "the mine worker", "a mine builder")
  // owner 2026-11-04: a thief, a bandit, a usurper... asks for a cell in the Dungeon (from 3250; before, an apprentice)
  [/\bthie(f|ves)|\brobbers?\b|\brob\b|\bbandits?\b|brigand|criminal|\boutlaws?\b|\bcrooks?\b|pickpocket|burglar|smuggler|highwayman|\bpoacher|usurper|traitor|dissident|assassin|\bsteal(ing)?\b|\barson(ist)?\b|\bprisoner|\bconvict\b|\bjail\b|\bgaol\b|\bdungeon\b|\bladr[oi]\b|brigant|\bbandit[oi]\b|criminal[ei]|fuorilegge|usurpator|traditor|prigionier|galeott|carcerat/, 'prisoner'],
  [/\bminers?\b|\bmining\b|\bmine\s*(worker|builder|digger|hand|labou?rer|man|men|owner)s?\b|\bowner of the mines?\b|\bminor in the (cave|mine)|\b(work|working|job|employment)\s+(in|at|down)\s+(the\s+|a\s+|your\s+)?mines?\b|\bquarry\s*man|\bpick\s*axe|minatore|miniera|cavatore/, 'miner'],
];

// "maybe later, when there are proper guards" is a wish for the kingdom, not a job request
const WISH = /\b(when|once|until|till|if|after)\s+(there|we|they|you|the kingdom|it)\b[^.!?,]*$|\bquando\s+ci\s+sar[àa]nno?\b[^.!?,]*$/;
// "I'm the town crier but can I be a teacher": the job they have, said before asking for another, is not the request
// (2026-11-04: "Im already a baker but... can I also be a blacksmith?")
const NOW_BEFORE = /\b(i'?m|im|i am)\s+(already\s+|still\s+)?(the\s+|a\s+|an\s+)?(town\s+|local\s+)?$/, NOW_AFTER = /^[\w\s'-]{0,25}\bbut\b/;
// owner 2026-11-04, from the comments of 2026-11-03: something on its way to the kingdom is no request ("i sure hope the bee
// hives get here", said by a merchant)
const ARRIVES = /^[\w-]*\s+(\w+\s+)?((get|gets|got|come|comes|is|are)\s+(here|built|finished|ready|done)|arrives?|opens?)\b/;
// owner 2026-11-01, from the comments of 2026-10-31: buying from someone is no request ("can I buy armor from the
// blacksmith", "get a crossbow from the craft smith": a guard was made a blacksmith), nor a question about others ("why is
// a bishop drinking", "where are the stonemasons", "are there ranks for the guards": a guard was made a bishop)
const NOT_ASKED = new RegExp([
  /\bfrom\s+(the\s+|a\s+|an\s+|my\s+|our\s+|your\s+|this\s+|that\s+)?(\w+\s+)?$/.source,
  /\b(buy|purchase|order|borrow|get|have)\s+(a|an|some|the|my|new|me|more)?\s*((?!job|role|position|work|career|chance|spot|place|apprentic)\w+\s+){0,3}$/.source,
  /\b(why|where|when|how|who|what)\s+(is|are|was|were|does|do|did)\s+(a|an|the|my|our|all|those|these|that|this)?\s*(\w+\s+)?$/.source,
  /\b(is|are)\s+there\b[^.!?]*$/.source,
  // owner 2026-11-04, from the comments of 2026-11-03: visiting or robbing someone is no request ("i shall visit the
  // blacksmith for new tools" made a carpenter a blacksmith, "rob a fisherman" made a jester a fisherman), nor a curse at
  // the start of a comment ("BLOODY TAX COLLECTOR" made a rat catcher a tax collector)
  /\b(visit|visits|visited|visiting|rob|robs|robbed|robbing|steal\s+from|raid)\s+(the|a|an|my|our|your|some|all)?\s*(\w+\s+)?$/.source,
  /\bfor\s+(new|more|some|better)\s+(\w+\s+)?$/.source,
  // owner 2026-11-05, from the comments of 2026-11-04: nor is fighting someone ("I wish to fight the knight at the tavern when
  // he's drunk. Or just beg near the other beggars" made a beggar a guard), the rest of that sentence included
  /\b(fight|fighting|beat|punch|duel|challenge)\s+(the|a|an|that|this|some|his|her|every)\b[^.!?]*$/.source,
  /(^|[.!?]\s*)(bloody|damn|damned|stupid|filthy|greedy|cursed|dirty)\s+$/.source,
  // owner 2026-11-07, from the comments of 2026-11-06/07: serving someone ("since I'm serving a Swordmaster" made a guard who
  // asked to be an archer a guard again), sending someone ("send in the knights"), "this bow", "those filthy bandits", and
  // "if any farmers are having problems with rats" (a rat catcher made a farmer) are no requests
  /\b(serve|serves|serving|served|work for|working for|follow|following)\s+(the|a|an|my|our|your)?\s*(\w+\s+)?$/.source,
  /\b(send|sends|sent|sending|summon)\s+(in\s+|out\s+)?(the|a|an|our|my|more|some|your)?\s*(\w+\s+)?$/.source,
  /\b(this|that|these|those)\s+(\w+\s+)?$/.source, /\bany\s+(\w+\s+)?$/.source,
  // owner 2026-11-09, from the comments of 2026-11-07/09: "an investigation into the guard team", "increase the numbers of
  // guards" are no requests (nor is one's own farm: the farmer's keyword above)
  /\b(investigation|investigate|inquiry|enquiry|look|looking)\s+(into|at)\s+(the\s+|our\s+)?(\w+\s+)?$/.source,
  /\b(numbers?|ranks|size)\s+of\s+(our\s+|the\s+)?(\w+\s+)?$/.source,
  // owner 2026-11-11, from the comments on the day 26 video: the job one leaves is no request ("I would like to quit my job as
  // guard and become a landlord" kept a guard a guard), nor is asking how ("How can I be a Noble?" made a tax collector)
  /\b(quit|quitting|leave|leaving|resign|resigning|retire|retiring|stop being|no longer)\s+(from\s+)?(being\s+)?(my\s+|the\s+)?((job|work|post|role|position)\s+)?((as|of|at)\s+)?(a\s+|an\s+|the\s+)?$/.source,
  /\bhow\s+(can|could|do|would|does)\s+(i|we|one|you|someone)\s+(be|become|get|get to be)\s+(a\s+|an\s+|the\s+)?$/.source,
  // owner 2026-11-17, from the comments of 2026-11-16: cheering others is no request ("glory to our military might, hail thy brave
  // warriors" made a hunter a guard)
  /\b(hail|glory\s+(to|for)|cheers?\s+(to|for)|long\s+live|praise\s+(to|for|be\s+to)?|salute)\s+(\w+\s+){0,3}$/.source,
  // owner 2026-11-25, from the comments of 2026-11-24/25: the people one goes with ("sneak into the camp with some guards" asked
  // for a guard), and congratulating someone ("congratulations on being knight", with an "I am proud" after it)
  // (only a group: "with my sword" still asks for a guard, "problems with rats" for a rat catcher)
  /\bwith\s+(some|a\s+few|several|other|the\s+other|my\s+fellow|our\s+fellow|two|three|four|five|\d+)\s+(\w+\s+)?$/.source,
  /\b(on|for)\s+(being|becoming)\s+(made\s+)?(a\s+|an\s+|the\s+)?(new\s+)?$/.source,
  // owner 2026-12-04, from the comments of 12-03 (paraphrased): asking someone else for something ("ask the carpenter to make
  // a ballista" made a guard who asked to be a sharpshooter a carpenter), the rest of that sentence included, and what others
  // do ("along with what the farmers do... I am a hunter" made a guard a farmer)
  /\b(ask|asks|asked|asking|tell|tells|told|order|orders|beg|begs)\s+(the|a|an|our|my|your|some)\s+((\w+\s+)?$|\w+\s+to\b[^.!?]*$)/.source,
  /\bwhat\s+(the|our|other|those|these|all\s+the)\s+(\w+\s+)?$/.source,
  // owner 2026-12-14, from the comments of 12-09..12-13: tales of others and people one remembers ("I remember tales of the
  // bakers sweets... I'm glad I listened" made a hunter a baker)
  /\b(tales?|stories|story|rumou?rs?|songs?|legends?|memories)\s+(of|about)\s+(the\s+|a\s+|an\s+|our\s+)?(\w+\s+)?$/.source,
  /\b(remember|remembered|recall|miss|missed)\s+(the|a|an|our|that|those)\s+(\w+\s+)?$/.source,
  // owner 2026-12-16, from the comments on day 61 (paraphrased): food brought to others ("I'd like to take the miners some fresh
  // loaves and bring them bread" made a farmer a baker)
  /\b(bring|brings|bringing|brought|deliver|delivering|share|sharing|eat|eating)\s+((the\s+|our\s+|your\s+|my\s+)?\w+\s+(?=some|more|fresh|warm|hot))?((them|some|the|a|an|my|our|more|fresh|warm|hot|good)\s+){0,3}$/.source,
  // owner 2026-12-22, from the comments on days 66-67 (paraphrased): comparing oneself with someone ("I have more than the tax
  // collector"), giving someone something ("hands gold to the tax collector"), wondering who will be the best ("who will be the
  // finest craftsman"), one's fellows, and others counted ("a quarrel between the next two citizens")
  /\b(than|(more|less|better|richer)\s+(\w+\s+)?then)\s+(the|our|your|any|some)\s+(\w+\s+)?$/.source,
  /\b(give|gives|gave|giving|pay|pays|paid|paying|donate|donates|donated|donating|hand|hands|handed|handing)\s+[^.!?]*\bto\s+(the|our|your|a)\s+(\w+\s+)?$/.source,
  /\bwho\s*('ll|\s+will|\s+is|\s+shall|\s+would)\s+(be|become|win)\s+[^.!?]*$/.source,
  /\b(my|our)\s+fellow\s+$/.source,
  /\b(between|among|amongst)\s+(the\s+|our\s+)?((next|first|last|other|two|three|new)\s+){1,3}(\w+\s+)?$/.source,
  // owner 2026-12-29, from the comments on days 69-73 (paraphrased): something wished for among others ("more say among the citizens" made
  // a guard a peasant; to be, live or work among them still asks), something one would like to see ("I'd like to see a siege" made a
  // sailor an engineer), and an order placed with a tradesman, the rest of that sentence included (a guard was made a blacksmith)
  /(?<!\b(be|am|live|work|serve|stand|fight|join|one)\s+)\b(among|amongst)\s+(all\s+)?(the|our|your|these|those)\s+(\w+\s+)?$/.source,
  /\b(see|seeing|watch|watching)\s+(a|an|some|more|the|our)\s+(\w+\s+){0,2}$/.source,
  /\b(make|place|put\s+in|have|got)\s+an\s+order\b(?!\s+for\s+me\b)[^.!?(]*$/.source,
].join('|'));
// owner 2026-12-22, the same comments: a job the writer says they do not have ("I will only watch, I'm not a craftsman" made a
// prisoner a carpenter); "I'm not a guard yet" and "why am I not a guard" still ask for it
// (owner 2026-12-29: "I ain't a scholar but an adviser" made an adviser a scholar)
const NOT_ONE = /(?<!\bwhy\s)\b((i'?m|i\s+am)\s+not|(i|i'?m|i\s+am)\s+ain'?t)\s+(really\s+)?(a|an|the)\s+$/, NOT_YET = /^[\w-]*\s*(yet\b|any\s*more\b|\?)/;
// owner 2026-12-23, from the comments on day 68 (paraphrased): the job one gives up ("bank owner instead of tax collector" made a priest
// a tax collector), also with "job" after it ("instead of the baker job")
const GIVEN_UP = /\b(inste?a?d\s+of|rather\s+than)\s+(being\s+|(working\s+)?as\s+|my\s+(job|role|work)\s+(as|of)\s+)?((just\s+)?(a|an|the|my|this)\s+)?(\w+\s+)?$/;
// owner 2026-11-17: nor are the people one leads ("I will lead the peasants' militia" made a merchant a peasant: the militia is
// the request); leading guards still asks for a guard
const LED = /\b(lead|leading|command|commanding|rally|rallying|gather)\s+(the\s+|my\s+|our\s+|your\s+|all\s+the\s+)?$/;
// owner 2026-12-16, day 61 (paraphrased): a job called out to someone whose services one wants ("Mercenary! The rebels need your
// services" made a prisoner a mercenary)
// a rally (owner 2026-12-18: a rebel calling the citizens to join them would have become a peasant): others are called to join
// the writer, who asks for nothing
const RALLY = /\bjoin\s+(me|us|my|our)\b/, FOR_ME = /\b(can|may|could|shall|might)\s+i\b|\bi\s*('d|'ll|will|would|want|wanna|wish|ask|request)\b|\b(make|let)\s+me\b/;
const CALLED = /^[\w-]*\s*[!,.:]/, YOUR_SERVICES = /(?<!\bat\s)\byour\s+(services?|help|aid|sword|blade)\b/;
// a job named as someone else's ("I'll be the executioner's friend"), or as taken ("blacksmith was taken so I want priest"), is
// no request for it (owner 2026-11-07)
const NOT_MINE = /^[\w-]*('s|s')\s/, TAKEN = /^[\w-]*\s+(was|is|were|are)\s+(already\s+)?(taken|full|gone)\b/;
// a thief, a bandit... asks for a cell; the bandits, those thieves (the night raid's, 2026-11-07) are others
const OTHERS = /^(\w+s|ladri|banditi|briganti|criminali|prigionieri|usurpatori|traditori|carcerati|galeotti)\b/;
// ...unless the commenter is one of them ('a band of brigands', 'can i become robbers', 'join the bandits')
const ONE_OF = /\b(band|gang|group|crew|one|leader|member|chief|head|captain|king)\s+of\s+(the\s+|those\s+)?$|\b(be|become|join|joining|am|i'?m|we'?re|we are)\s+(the\s+|a\s+|one\s+of\s+the\s+)?$/;
// ...unless a word like "job" follows the job: "can I get a blacksmith job" asks for the blacksmith
// (owner 2026-11-17: "might I give a suggestion, focus our manpower on the blacksmiths" made a guard a blacksmith)
const ADVICE = /\bi\s+(also\s+|would\s+|strongly\s+)?(advise|recommend|suggest)\b|\bmy\s+(advice|suggestion)\b|\bin\s+my\s+opinion\b|\b(give|make|offer|have)\s+(you\s+)?(a|one|some)\s+(suggestion|advice|idea)\b/;
// "may I give a suggestion" is no asking for a job (ASKS reads "may I")
const SUGGEST = /\b(may|might|can|could)\s+i\s+(give|make|offer)\s+(you\s+)?(a|one|some)\s+(suggestion|advice|idea)\b/g;
const ASKS = /\b(make\s+me|can\s+i|could\s+i|may\s+i|let\s+me\s+be|i\s+(want|wish|would\s+like|'d\s+like)\s+to\s+(be|become)|i\s+request)\b/;
// Owner 2026-11-10: a comment that only talks about the video ("the tavern looks great", "send him to jail", "this channel
// is the goat") changed the job of the commenter's villager. A commenter who already has a villager changes job only when
// the comment asks (simulate.js: `asks`): a word of asking, or nothing but the job ("blacksmith", "guard now"). A first
// comment still takes the job it names, whatever the wording. A cell in the Dungeon is by request only (owner 2026-11-04):
// the place named alone ("the new dungeon looks amazing") asks for nothing, even in a first comment.
const INTENT = new RegExp([
  /\b(can|could|may|might|shall|should)\s+(i|l|we|u|you)\b/.source, // (\"Can l be a doctor\", a small L)
  /\b(make|made|let|turn|put|throw|lock|send|sign|hire|give|grant|assign|promote|appoint|call|name|count|permit|allow)\s+(me|my)\b/.source,
  /\bi\s*('d|'ll|'m|\s+am|\s+will|\s+would|\s+shall|\s+wanna|\s+want|\s+wish|\s+choose|\s+pick|\s+request|\s+ask|\s+hope|\s+need|\s+take|\s+claim|\s+apply|\s+volunteer|\s+become|\s+be|\s+gotta|\s+must|\s+should)\b/.source,
  /\b(im|id|ill)\s+(a|an|the|be|like|love|now|gonna|going)\b/.source,
  /\bi\s+can\s+(be|become)\b/.source, // (owner 2026-12-14: "by any chance i can be chief of bowman")
  /\b(wanna|want(ing|ed)?\s+to|wish(ing|ed)?\s+to|like\s+to|love\s+to|going\s+to|gonna)\s+(be|become|work|join|change|switch|try)\b/.source,
  /(?<!\b(good|nice|great|amazing|awesome|fine|cool|best)\s)\bjob\b|\b(role|position|profession|occupation|career|apprentice\w*|employment|hired?|request(ing)?|ask(ing|ed)?)\b|\bto\s+(be|become)\s+(a|an|the)\b/.source,
  /\b(pls+|plz+|please|pleas)\b|\b(change|switch|swap|instead|from now on|rather be|me as)\b/.source,
  /\b(voglio|vorrei|posso|fammi|fatemi|rendimi|diventare|lavoro|lavorare|per\s+favore)\b|\b(fare|essere)\s+(il|la|lo|un|una)\b/.source,
].join('|'));
const CELL = /^(jail|gaol|dungeon)$/;
// owner 2026-11-20, from the comments on the day 35 video: the Dungeon named as a place ("guards at the gate of the
// dungeon", "once the dungeon opens") asks for no prisoner; nor does fighting there (owner 2026-12-01, the comments of
// 11-29, paraphrased: "may I battle in the dungeon with my hawk" asks for the falconer); nor does waiting for it (owner
// 2026-12-11, day 56: "I'm waiting for the dungeon")
const CELL_PLACE_BEFORE = /\b(when|once|until|after|before|of|at|for|guard|guards|guarding|open|opens|build|builds)\s+(the\s+)?$|\b(fight|fights|fighting|battle|duel|dueling|duelling|spar|sparring)\s+(in|at|inside)\s+(the\s+)?$/;
const CELL_PLACE_AFTER = /^\w+\s+(opens?|is\s+(built|open|ready|done)|will\s+(open|be))\b/;
/** True when the comment asks for something (a word of asking), or is too short to be about anything else. */
export function asksFromText(text) {
  const t = plainText(text).toLowerCase().replace(/[’‘]/g, "'");
  return INTENT.test(t) || t.split(/[^\p{L}\p{N}']+/u).filter(Boolean).length <= 2;
}
const JOB_AFTER = /^[\w-]*\s+(job|role|position|apprenticeship|work)\b/;
// "Ordinary citizen, will take a job of hunter": the job named after "a job of", "work as"... is the request, whatever came first
// (2026-11-05: "as the first priest i request to be archbishop": the job after "want / request to be" comes first)
// (owner 2026-11-25: "my job (scribe), so I want to change to become a librarian": the job after "change to" comes first)
const JOB_OF = /\b(change|switch|move)\s+(to|into)\s+((be|become)\s+)?(a\s+|an\s+|the\s+)?$|\b(job|work|career|role|position|post)\s+(of|as)\s+(a\s+|an\s+|the\s+)?$|\b(want|wish|request|ask|like|love|hope)\s+to\s+(be|become)\s+(a\s+|an\s+|the\s+)?$|\b(i|we)\s+(now\s+)?(want|choose|pick|take)\s+(a\s+|an\s+|the\s+)?$/;

// Comment text is untrusted input. It is never run, never passed to a shell, a template or a language model:
// only the fixed regexes in this file read it, and then it is dropped. plainText() makes it safe to scan: a
// bounded length (no slow regex on a 10,000-character comment) and no control or format characters (zero-width
// spaces, bidi overrides) that could hide a word from the keywords or flip how a name is shown.
const MAX_TEXT = 2000;
export function plainText(raw) {
  return String(raw ?? '').slice(0, MAX_TEXT * 2).normalize('NFKC').replace(/[\p{Cf}\p{Co}\p{Cs}]+/gu, '').replace(/\p{Cc}+/gu, ' ').slice(0, MAX_TEXT);
}

// owner 2027-01-02, from the comments on the day 75 video: somebody getting drunk for the new year asks for no job (a hunter became a
// beggar); what they ask after it in the same sentence counts
const DRINKS = /\b((getting|got|gotten)\s+(\w+\s+)?drunk|(i'm|im|i\s+am|i'll|i\s+will|going\s+to|gonna)\s+((just|now|only|still)\s+)?drink(ing)?)\b[^.,!?]*?(?=\b(so|and|but|can|could|may|make|let|please)\b|[.,!?]|$)/g;

/** Requested jobs in the order they appear in the comment (no duplicates). */
export function wantsFromText(text) {
  const t = plainText(text).toLowerCase().replace(/[’‘]/g, "'").replace(BRAWL_ALL, ' ').replace(DRINKS, ' ');
  if (ADVICE.test(t) && !ASKS.test(t.replace(SUGGEST, ' '))) return [];
  if (RALLY.test(t) && !FOR_ME.test(t)) return [];
  // the name asked for is not a job: "call me Hunter, I want to bake" asks for the baker
  const n = NAME_RE.exec(t);
  const nameAt = n ? [n.index + n[0].length - n[1].length, n.index + n[0].length] : [-1, -1];
  const hits = [], asks = INTENT.test(t);
  for (const [re, job] of KEYWORDS) {
    const g = new RegExp(re.source, 'g');
    for (let m = g.exec(t); m; m = g.exec(t)) {
      if (m.index >= nameAt[0] && m.index < nameAt[1]) continue;
      if (job === 'prisoner' && CELL.test(m[0]) && (!asks || CELL_PLACE_BEFORE.test(t.slice(Math.max(0, m.index - 25), m.index)) || CELL_PLACE_AFTER.test(t.slice(m.index)))) continue;
      if (WISH.test(t.slice(Math.max(0, m.index - 60), m.index)) || ARRIVES.test(t.slice(m.index))) continue;
      if (NOW_BEFORE.test(t.slice(Math.max(0, m.index - 20), m.index)) && NOW_AFTER.test(t.slice(m.index))) continue;
      if (NOT_ASKED.test(t.slice(Math.max(0, m.index - 50), m.index)) && !JOB_AFTER.test(t.slice(m.index))) continue;
      if (GIVEN_UP.test(t.slice(Math.max(0, m.index - 50), m.index))) continue;
      if (NOT_ONE.test(t.slice(Math.max(0, m.index - 30), m.index)) && !NOT_YET.test(t.slice(m.index + m[0].length))) continue;
      if (YOUR_SERVICES.test(t) && CALLED.test(t.slice(m.index)) && /(^|[.!?]\s*)((hey|hello|oh|dear|you|the|my)\s+)*$/.test(t.slice(0, m.index))) continue;
      if (job !== 'guard' && LED.test(t.slice(Math.max(0, m.index - 30), m.index))) continue;
      if (NOT_MINE.test(t.slice(m.index + m[0].length)) || TAKEN.test(t.slice(m.index + m[0].length)) || (job === 'prisoner' && OTHERS.test(t.slice(m.index)) && !ONE_OF.test(t.slice(Math.max(0, m.index - 30), m.index)))) continue;
      hits.push([JOB_OF.test(t.slice(Math.max(0, m.index - 25), m.index)) ? -1 : m.index, job, m.index]);
      break;
    }
  }
  // (at the same place the archer comes first: "a warrior with a bow" asks for the archer, owner 2026-12-08)
  return [...new Set(hits.sort((a, b) => a[0] - b[0] || a[2] - b[2] || (b[1] === 'archer') - (a[1] === 'archer')).map((h) => h[1]))];
}

/**
 * Jobs a villager can take today: everything unlocked by the reached tiers and by the goals the Treasury paid for (`funded`,
 * owner 2026-12-01), plus the request-only ones; never an earned one.
 */
export function availableJobs(population, funded = []) {
  const out = new Set(Object.entries(JOBS).filter(([id, j]) => j.requestOnly && id !== 'apprentice' && !MERGED[id]).map(([id]) => id));
  for (const t of [...tiersReached(Math.max(1, population)), ...TIERS.filter((x) => funded.includes(x.id))]) {
    t.unique.forEach((j) => out.add(mergedJob(j)));
    Object.keys(t.pool).forEach((j) => out.add(mergedJob(j)));
  }
  for (const j of out) if (JOBS[j].earned) out.delete(j);
  return out;
}

/** The tier that unlocks a job (for "apprentice until ..."). */
export function tierOfJob(job) {
  return TIERS.find((t) => [...t.unique, ...Object.keys(t.pool)].some((j) => mergedJob(j) === job)) || null;
}

// The waiting list (owner 2026-12-02, from the comments of 2026-11-28..30: those asking every day felt ignored, yet most
// were apprentices waiting for a trade the kingdom has not reached): the name tag and the narrator say when it arrives.
/** An apprentice's name tag: "Apprentice Judge · at 3,400 subs" (the subscribers of the goal that brings the trade; "subs" from
 * owner 2026-12-14: a commenter asked what "at 3,400" meant). */
export function apprenticeLabel(wants) {
  const t = tierOfJob(wants);
  return `Apprentice ${JOBS[wants]?.label || wants}${t ? ` · at ${t.at.toLocaleString('en-US')} subs` : ''}`;
}

// A trade title the owner gives by hand (owner 2026-12-02: lorenzo4797, the merchant who asked every day for the potato
// monopoly, is the "Potato Merchant"; scripts/title.js): names[id].title, shown while the villager keeps that job
// (names[id].titleJob). Never from a comment, never a royal or noble title (CLAUDE.md).
const NOT_TITLE = /\b(king|queen|prince|princess|lord|lady|duke|duchess|earl|count|countess|baron|baroness|marquis|noble|royal|emperor|empress|sir|dame|majesty|highness|knight|cavalier|captain)\b/i;

/** Sets the owner's title on villager `id` for their current job; throws on a royal, noble or earned title. */
export function giveTitle(state, id, title) {
  const n = state.names?.[id];
  const t = String(title || '').trim();
  if (!n) throw new Error(`no villager #${id}`);
  if (!/^[A-Za-z][A-Za-z' -]{1,29}$/.test(t)) throw new Error(`"${t}": letters, spaces, ' and - only, 2-30 characters`);
  if (NOT_TITLE.test(t)) throw new Error(`"${t}": no royal, noble or earned titles (owner's rule)`);
  n.title = t;
  n.titleJob = n.job;
  return t;
}

/** The line under a name tag's name: the owner's title, "Apprentice Judge · at 3,400", a guard's rank, or the job. */
export function tagSub(n, job = n.job) {
  // owner 2026-12-02, trade levels: " · LV n" after the job or title (src/sim/levels.js)
  const lv = n.level > 0 ? ` · LV ${Math.min(10, n.level)}` : '';
  if (n.title && n.titleJob === job) return n.title + lv;
  if (job === 'apprentice' && n.wants) return apprenticeLabel(n.wants) + lv;
  // owner 2026-12-14: a guard's rank by level, "Sergeant · LV 7", a Knight at 10 (levels.js GUARD_RANKS)
  return (rankOf(job, n.level) || JOBS[job]?.label || job || '') + lv;
}

/**
 * The apprentices waiting, by the goal that brings their trade, nearest first: [{ tier, at, goal, count, gold? }]
 * (gold: what the Treasury still needs when it saves for that goal).
 */
export function waitingList(state) {
  const by = new Map();
  for (const n of Object.values(state.names || {})) {
    const t = n.job === 'apprentice' && n.wants ? tierOfJob(n.wants) : null;
    if (!t) continue;
    if (!by.has(t.id)) {
      const tr = state.treasury;
      by.set(t.id, { tier: t.id, at: t.at, goal: t.goal, count: 0, ...(tr?.goal === t.id ? { gold: Math.max(0, tr.price - tr.raised) } : {}) });
    }
    by.get(t.id).count += 1;
  }
  return [...by.values()].sort((a, b) => a.at - b.at);
}

// "I can't see myself", "my name wasn't there", "dove sono?": the commenter did not find their villager in
// the last short. Owner (2026-10-21): they come first in the next one (src/sim/featured.js).
// Owner (2026-10-27): so do those asking to be seen, "Day 3 of asking to be a baker", "am I a guard?", "what job do I have",
// "my comments haven't been heard".
const NUM = String.raw`(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)`;
// (owner 2026-12-11, day 55: "am I the tax collector that appeared the most, I wonder" is no complaint: "am I the ... that/who")
// (2026-11-04: "Day 5 Ov asking", "part nine of asking", "still haven't seen my guard self", "I havent seen my name", "Can I be
// in the next one", "have i become a butcher yet", "unsure if I have found employment at the mines")
const COMPLAINT_RE = new RegExp([
  String.raw`\b(day|part)\W{0,3}${NUM}(\s+or\s+${NUM})?\W{0,3}((of|for|ov|off)\s+)?(asking|begging|requesting|waiting|trying|wanting|commenting)\b`, String.raw`\bday\W{0,3}${NUM}\W{0,3}for\b[^.!?]*\?`, String.raw`\b(giorno|day)\s*${NUM}\s+(che|di|in cui)\s+(chiedo|aspetto)\b`,
  /\bam i (a|an|the|still a|still an)\b(?![^.!?]{0,30}\b(that|who|which)\b)|\bam i (in|on|here|there|real|alive|named|shown|even)\b/.source, /\bdo i (exist|have a (job|house|name|villager))\b/.source,
  /\b(what|which)('?s| is| was)? my (job|villager|house|name|role)\b/.source, /\b(what|which) (job|role|work) (do|did|have|am) i\b/.source,
  /\b(no idea|don'?t know|do not know|not sure) (what|which) (job|role|villager)\b/.source,
  /\b(haven'?t|have not|hasn'?t|has not|wasn'?t|was not|weren'?t|were not|not) been (heard|seen|noticed|read|answered|picked|chosen|granted)\b/.source, /\bnever (got |been )?(picked|chosen|granted|answered|noticed)\b/.source, /\bnotice me\b/.source,
  /\b(che|quale) lavoro (ho|faccio|mi)\b/.source, /\bsono (un|una|uno|ancora)\b[^.!?]*\?/.source,
  /\b(can'?t|cannot|can not|couldn'?t|could not|didn'?t|did not|don'?t|do not|never)\s+(see|find|spot)\s+(me|myself|my\b)/,
  /\b(haven'?t|havent|have not|never)\s+(yet\s+)?(seen|found|spotted)\s+(me|myself|my\b)/, /\b(be|appear|put me|show me)\s+in\s+(the\s+)?next\s+(one|video|short|episode|day)\b/,
  // (2026-11-05: "Day 8 or 9 of asking", "Waht abot meee", "I never got my job", "I still wait for an employment in the mines")
  // (2026-11-11: "13. Day of asking for a job", "yo how do I see who I am")
  String.raw`\b${NUM}\W{0,3}(st|nd|rd|th)?\W{0,2}day\s+(of|for)\s+(asking|begging|requesting|waiting|trying|wanting|commenting)\b`,
  /\bhow\s+(do|can|could|would)\s+i\s+(see|find|know|tell|check)\s+(who|where|which|what|if)\b/, /\bwho\s+am\s+i\b/, /\bwhich\s+(one|villager)\s+(am\s+i|is\s+(me|mine))\b/,
  /\bw[ha]{1,3}t\s+ab[ou]{1,2}t\s+me+\b/, /\bnever (got|had|received) (my|a) (job|villager|name|role)\b/, /\bstill wait(ing)? for (an? |my )?(employment|job|work|position|role|villager)\b/,
  /\bhave i (become|been made|been given|got|gotten)\b/, /\b(unsure|not sure|wondering)\s+(if|whether)\s+i\s+(have|am|got|was|'?m)\b/,
  // (owner 2026-12-22: a misspelt "where am I", never having shown up, a drawn-out "me please")
  /\bwere\s+am\s+i\b(?=[^.!?]{0,3}($|[.!?]|\bi'?m\b))/, /\b(don'?t think|haven'?t|have not|never)\s+(i'?ve\s+|i\s+have\s+|i\s+)?(ever\s+)?(shown|showed)\s+up\b/, /^\W*me+\W+(pl+[sz]+|please)\W*$/,
  // (owner 2026-12-23, day 68: a role never given, neither this nor that, "please recognize my comment")
  /\b(haven'?t|have not|hasn'?t|has not|never|wasn'?t|was not)\s+(yet\s+)?((been\s+)?(given|granted|assigned)|got|gotten|received)\s+(the|a|an|my|any)\s+([\w-]+\s+){0,3}(job|role|position)\b/,
  /\bi(\s+a|')?m\s+(still\s+)?(not|neither)\s+(a|an)\s+([\w-]+\s+){1,2}nor\s+(a|an)\b/, /\brecogni[sz]e\s+(me|my\s+(comment|request|message)s?)\b/, /\b(notice|pl+[sz]+\s+read|please\s+read)\s+my\s+(comment|request|message)s?\b/,
  /\bwhere\s+(am i|is my|'?s my|are my)\b/, /\bwhere'?s my\b/, /\bwhere('?s| is| was) (me|i)\b/,
  /\bi'?m not (in|there|on)\b/, /\bi (wasn'?t|was not|am not) (in|shown|on)\b/, /\bnot (in )?(the|this) (video|short)\b/,
  // (owner 2026-12-08, from the comments of day 52: "I wasn't there" said of the story's event is no complaint; alone, or "in
  // the video", it is)
  /\bi (wasn'?t|was not|am not) there\b(?=\W*((in|on) (the|this|that|your|ur|today'?s) (video|short|episode)\b|$))/,
  /\b(no|not|without|missing)\s+my\s+(name|villager)\b/, /\bmy (name|villager)\s+(isn'?t|wasn'?t|is not|was not|never|didn'?t|did not)\b/,
  /\bforgot (about )?me\b/, /\bstill not (in|on|part of) (the|this|your|ur) (village|kingdom|town|video)\b/, /\bstill (looking|searching) for (myself|me|my villager)\b/, /\bwhere did my\b/,
  /\bnon mi (vedo|trovo|avete|hai|si vede)\b/, /\bnon (c'?è|c'?era|vedo|trovo|si vede) (il )?mio\b/, /\bdove sono( io)?\b/, /\bio non (ci )?sono\b/, /\bmi (avete|hai) dimenticat/,
].map((r) => (typeof r === 'string' ? r : r.source)).join('|'), 'i');

/** True when the comment says the commenter could not find themselves in the video, or asks to be seen. */
export function complainsFromText(text) {
  return COMPLAINT_RE.test(plainText(text).replace(/[’‘]/g, "'"));
}

// "overthrow the king", "kill the king", "down with the king", "revolution!", "abbasso il re": a would-be rebel. Owner
// (2026-10-27): at most once every 7 days the newest one spends a day in the pillory, pelted with tomatoes (stories.js).
const KING = String.raw`(the |our |this |that |your |his |my |da |le )?(king|kingdom|crown|throne|monarchy|majesty|ruler)`;
const UPRISING = String.raw`(revolution|revolt|rebellion|rebel|rebels|uprising|insurrection|mutiny|treason|coup|anarchy|regicide|usurper|traitor)\b`;
const REBEL_RE = new RegExp([
  String.raw`(?<!\b(never|not|n't|dont|wont)\s+(ever\s+)?)\b(overthrow|over throw|overthrown|overthrowing|kill|killing|murder|assassinate|dethrone|depose|behead|usurp|topple|betray|defeat|destroy|stab|poison|take down|takedown|eradicate|conquer|burn down|burn|raze|sack|pillage|plunder|ransack|attack|invade|besiege|siege|storm)\s+(the entire |the whole |this whole )?${KING}\b`,
  String.raw`\bdown with ${KING}\b`, String.raw`\b(steal|take|seize|claim)\s+(the |your |the king'?s |his )?(crown|throne)\b`, String.raw`\bi('?ll| will| shall)\s+be (the )?(new )?king\b`,
  // (owner 2026-11-10: the words alone only in a comment of a few words, "revolution!"; in a longer one the commenter says
  // it of themselves, "we start a revolution", not of the video, "the rebels got tomatoes", "this is treason lol")
  String.raw`^\W*(\w+\W+){0,1}${UPRISING}\W*(\w+\W*)?$`,
  // (owner 2026-11-20, the day 35 video: "our rebel band" is one; "we pray there is no rebellion" and "I forgive the rebel"
  // are not)
  // (owner 2026-12-11: "I'm curious as to what the traitor did", of the video's rebel, put a loyal baker in the pillory: a
  // word with "the", "that", "this" before it is someone else's)
  // (owner 2026-12-14: "why am I a would be traitor?? I've been loyal" put the same baker back on the list: a question "am I",
  // and the video's "would-be" label, are no rebel)
  String.raw`(?<!\b(am|why|are|was)\s)\b(i|we|let'?s|me|my|our)\b(?:(?!\b(?:dont|don'?t|do not|not|never|no|won'?t|wont|hope|pray|forgive|forgiven|against|stop|fight|fighting|would\s*-?\s*be|wannabe)\b)[^.!?]){0,40}(?<!\b(the|that|this|those|these)\s)\b${UPRISING}`,
  String.raw`\b(start|starting|join|joining|begin|lead|leading|plan|planning|plot|plotting|time for|viva la|long live the|call for|need|want)\s+(a |an |the )?${UPRISING}`,
  // (owner 2026-12-11, the comments of days 55-56: "the rebel army marches on the kingdom... WHO WILL JOIN ME", "all citizens
  // rise up and rebel!")
  String.raw`\b(rise|rising)\s+up\s+(and\s+)?(rebel|revolt|against)\b`,
  // (owner 2026-12-14: anywhere in the comment, "the rebel army will take the rivers... we have laid siege to the kingdom...
  // WHO WILL JOIN ME" was 300 characters long)
  String.raw`\b(rebel|rebels|rebellion|revolution|revolt|uprising)\b[\s\S]{0,1000}\bwho\s+(will|shall|wants\s+to|is\s+going\s+to)\s+join\s+(me|us)\b`,
  String.raw`\b(lay|lays|laid|lain|laying|put|set)\s+siege\s+(to|on)\s+${KING}\b`,
  // (owner 2026-12-22: the rebel's speech that never says the word: freedom from the kingdom's chains, victory over it)
  String.raw`\bvictory over ${KING}\b`, String.raw`\bfree(d|dom)?\s+from\s+the\s+(shackles|chains|tyranny|rule|grip|clutches)\s+of\s+${KING}\b`,
  /\b(uccidere|uccido|ammazzare|ammazzo|rovesciare|rovescio|detronizzare|spodestare|tradire)\s+(il |del )?re\b/.source,
  /\babbasso (il )?re\b/.source, /\b(rivoluzione|ribellione|rivolta|ribelle|ribelli|colpo di stato|tradimento|traditore)\b/.source,
].join('|'), 'i');

// owner 2026-10-29: only "!join", anywhere in the comment ("count me in !join"), enters the commenter's villager, if a guard,
// for the games at the Tournament Ground (simulate.js, stories.js); a plain "join" ("can I join the army") does not.
// Owner 2026-11-23: "join!" counts too (the voice said "type join!", and many wrote the mark after the word)
// Owner 2026-11-24: "! join" with a space counts too, but not a sentence ending in "!" before it ("Great video! Join the rebels")
// Owner 2026-12-22: the mark alone, or the mark, a space and other words ("!", "! I want to win") counts too: the caption of the contest's
// call (2026-12-20) showed "exclamation mark" and four people wrote just that; never another command or a vote ("! give", "! A")
const JOIN_RE = /!join\b|(?<![\p{L}\p{N}])! join\b|\bjoin ?!|^\s*!\s*$|^\s*!\s+(?!\s|join|(?:vote|give|buy|upgrade|answer|trade|fight|north|east|south|west|[ab12])(?![\p{L}\p{N}]))/iu;

// owner 2026-12-01, the coin shop: "!give" gives gold to the Treasury (owner 2026-12-02: 1 gold, whatever number follows:
// people start with 100 and could fund a building in a day; nothing of the comment is kept), "!buy sign" buys a sign with
// the name at the gate (only the item is kept)
const GIVE_RE = /!\s*give(?![\p{L}])/iu, BUY_RE = /!\s*buy\s+(?:a\s+)?sign\b/i;

// owner 2026-11-10: "!vote A" or "!vote B" ("!vote 1", "!vote 2") is a vote in the kingdom's vote (stories.js `vote`), one for
// each commenter; only the letter is kept
const VOTE_RE = /!\s*vote\b[:\s-]*(?:for\s+)?(?:option\s+)?([ab12])\b/i;
// owner 2026-12-08, from the comments of days 52-53: many wrote "!A", "A!", "B !" or the letter alone ("B ,"); those are votes
// too. "!A" anywhere (no space: "Great! A boat race" is no vote), "A!" only at the start, the letter alone only as the whole
// comment
const VOTE_MARK_RE = /(?<![\p{L}\p{N}])!([ab12])(?![\p{L}\p{N}'])|^[^\p{L}\p{N}]*([ab12])\s?!(?![\p{L}\p{N}])|^[^\p{L}\p{N}]*([ab12])[^\p{L}\p{N}]*$/iu;

/** 'a' or 'b' when the comment votes, else null. */
export function voteFromText(text) {
  const t = plainText(text).trim();
  const m = VOTE_RE.exec(t) || VOTE_MARK_RE.exec(t);
  const k = m && (m[1] || m[2] || m[3]);
  return k ? { a: 'a', 1: 'a', b: 'b', 2: 'b' }[k.toLowerCase()] : null;
}

/** 1 when the comment gives to the Treasury ("!give", "!give 20": always 1 gold, owner 2026-12-02), else null. */
export function giveFromText(text) {
  return GIVE_RE.test(plainText(text)) ? 1 : null;
}

// owner 2026-12-02, trade levels (src/sim/levels.js): "!upgrade" buys the next level of the villager's trade
const UPGRADE_RE = /(?:^|\s)!\s*upgrade(?![\p{L}\p{N}_])/iu;

/** True when the comment asks for the next trade level ("!upgrade"), else null. */
export function upgradeFromText(text) {
  return UPGRADE_RE.test(plainText(text)) ? true : null;
}

// owner 2026-12-19, the Explorers (src/sim/explore.js): "!north", "!east", "!south", "!west" is a vote for where they walk next;
// only with the mark at the start, after a space or right after another command ("!trade!north"), and the whole word ("north", "Let's go north!",
// "wow!east" and "!northern" are none), the last one counts
const HEADING_RE = /(?:^|\s|(?<=(?:^|\s|\w)!\s*(?:trade|fight|upgrade|give|north|east|south|west)))!\s*(north|east|south|west)(?![\p{L}\p{N}])/giu;

/** 'north', 'east', 'south' or 'west' when the comment asks for a direction, else null. */
export function headingFromText(text) {
  const all = [...plainText(text).matchAll(HEADING_RE)];
  return all.length ? all[all.length - 1][1].toLowerCase() : null;
}

// owner 2026-12-19, the timed events (src/sim/happenings.js): "!trade" with the caravan or the traders, "!fight" the bandits; the mark at
// the start or after a space, as the directions. Taken out of the comment before the job requests are read: "!trade" asks for no
// merchant, "!fight in the tavern" for no brawl
const DEED_RE = /(?:^|\s|(?<=(?:^|\s|\w)!\s*(?:trade|fight|upgrade|give|north|east|south|west)))!\s*(trade|fight)(?![\p{L}\p{N}])/giu;

/** The comment without its commands of a timed event, and which of them it had: { rest, trade, fight }. */
export function deedsFromText(text) {
  const t = plainText(text), said = new Set([...t.matchAll(DEED_RE)].map((m) => m[1].toLowerCase()));
  return { rest: t.replace(DEED_RE, ' '), trade: said.has('trade'), fight: said.has('fight') };
}

// a sentence round one of the new commands ("!trade with the traders please", "!fight the bandits at the docks", "!south please, I
// want fish") names trades and places without asking for them: beside a command only words that ask outright for a job do, and only
// up to the end of their sentence or the next command ("can I work with the traders", "I want to join the fight" are about the event)
const OUTRIGHT = /\b(?:(?:make|turn|call)\s+me|(?:can|could|may)\s+i\s+(?:please\s+)?(?:be|become|work(?!\s+(?:with|for|alongside)\s+(?:the\s+|these\s+|those\s+)?(?:trader|merchant|caravan|bandit)))|let\s+me\s+(?:be|work(?!\s+(?:with|for|alongside)\s+(?:the\s+|these\s+|those\s+)?(?:trader|merchant|caravan|bandit)))|(?:want|wish|like|love|hope)\s+to\s+(?:be|become|work(?!\s+(?:with|for|alongside)\s+(?:the\s+|these\s+|those\s+)?(?:trader|merchant|caravan|bandit))|join\s+the\s+(?!(?:trad|merchant|caravan|bandit|fight|raid)))|wanna\s+(?:be|become)|(?:change|switch)\s+(?:my\s+job\s+)?(?:in)?to|job\s+(?:of|as)|(?:voglio|vorrei|posso)\s+(?:essere|diventare|fare|lavorare)|(?:voglio|vorrei)\s+(?:(?:il|lo|la|un|una)\s+|l')(?!mercant|carovan|bandit))\b[^.!?\n]*/giu;

/** The jobs a whole comment asks for (its "!answer" taken out already), whatever commands it has. */
export function jobsFromText(text) {
  const { rest, trade, fight } = deedsFromText(text);
  if (!trade && !fight && !headingFromText(text)) return wantsFromText(rest);
  return [...new Set((plainText(text).replace(/[’‘]/g, "'").match(OUTRIGHT) || []).flatMap(wantsFromText))];
}

/** The item a comment buys ("!buy sign"), or null. */
export function buyFromText(text) {
  return BUY_RE.test(plainText(text)) ? 'sign' : null;
}

/** True when the comment asks to enter the games. */
export function joinFromText(text) {
  return JOIN_RE.test(plainText(text));
}

// owner 2026-11-07: a scholar answers the King's riddle with "!answer" and the answer after it, to the end of the line or
// the next "!" ("!answer the jester!"). Only the riddles' fixed regexes read it (riddles.js), and the answer is taken out
// of the comment before the job and name requests are read, so "!answer the jester" never asks to be a jester
const ANSWER_RE = /!\s*answer\b[:\s-]*([^!\n]{0,80})/gi;

/** The ids of the riddles whose answer the comment names anywhere, with or without "!answer" (owner 2026-12-29: on the riddle's own video only that word is looked for). */
export function guessesFromText(text) {
  const t = plainText(text).toLowerCase();
  return RIDDLES.filter((q) => q.re.test(t)).map((q) => q.id);
}

/** The comment without its "!answer ..." parts, and the ids of the riddles those parts answer right. */
export function answerFromText(text) {
  const t = plainText(text);
  const answers = new Set();
  for (const m of t.matchAll(ANSWER_RE)) {
    const said = m[1].toLowerCase();
    for (const q of RIDDLES) if (q.re.test(said)) answers.add(q.id);
  }
  return { rest: t.replace(ANSWER_RE, ' '), answers: [...answers] };
}

// owner 2026-11-17: "a tavern fight", "bar brawl", "a fight in the tavern", "rissa all'osteria": the commenter asks for the
// brawl in the tavern and is one of the two who fight (stories.js `brawl`, `names[id].brawlDay`). The words are no job request
// ("we need a tavern fight" never asks for the innkeeper, "fight at the inn" never for the guard: wantsFromText takes them out)
const BRAWL_RE = /\b(tavern|inn|pub|bar|alehouse)\s*(fight|brawl|scuffle|punch\s*-?\s*up|fist\s*fight)s?\b|\b(fight|brawl|scuffle|fist\s*fight)s?\s+(in|at|inside)\s+(the\s+|a\s+)?(tavern|inn|pub|bar|alehouse)\b|\b(rissa|scazzottata)\b[^.!?]{0,30}\b(taverna|osteria|locanda)\b/i;
const BRAWL_ALL = new RegExp(BRAWL_RE.source, 'gi');

/** True when the comment asks for a fight in the tavern. */
export function brawlFromText(text) {
  return BRAWL_RE.test(plainText(text));
}

// owner 2026-12-09, from the comments of day 54 (the day before the pie eating contest, many asked to be in it: "I want to
// join the pie eating contest", "can I participate in the contest", "can I be put in the pie eating contest?", or just "Pie"):
// the commenter is one of the three at the table (stories.js `pies`, `names[id].pieDay`). A contest named without the pies
// counts too (the vote's contest is the one they mean); the words are no job request
const PIE_ENTER = String.raw`(join|joining|enter|entering|participate|participating|compete|competing|sign\s+(me\s+)?up|put\s+(me\s+)?in|be\s+in|take\s+part|partecipare|partecipo|entrare)`;
const PIE_CONTEST = String.raw`(pies?[\s-]*(eating\s+)?(contest|competition|challenge)|eating\s+(contest|competition|challenge)|contest|competition|gara(\s+delle\s+torte)?)`;
const PIE_RE = new RegExp(String.raw`\b${PIE_ENTER}\b[^.!?\n]{0,30}\b${PIE_CONTEST}\b|^[^\p{L}\p{N}]*(pies?|torta|torte)[^\p{L}\p{N}]*$`, 'iu');

/** True when the comment asks to be in the pie eating contest. */
export function pieFromText(text) {
  return PIE_RE.test(plainText(text).replace(/[’‘]/g, "'"));
}

/** True when the comment talks of overthrowing the king (a rebel for the pillory). */
export function rebelFromText(text) {
  return REBEL_RE.test(plainText(text).replace(/[’‘]/g, "'"));
}

// "call me Violet", "a carpenter named henry", "can I be a villager called sopita?", "chiamami Pino".
// Only the chosen name is kept (cleaned and checked like any display name in simulate.js).
const NAME_RE = /\b(?:(?:call me|(?<!\bso[\s-])called|named)(?: as)?(?: (?:sir|ser|lady|mr|mrs|miss|dr)\b\.?)?|my name is sir|my villager?'?s? name (?:is|will be|should be)|name me(?: as)?|name (?:one|it|him|her|mine|my villager|a villager)(?: after)?|i(?:'m| am) sir|chiamami|chiamato|chiamata|mi chiamo)\s+["“'‘]?([\p{L}][\p{L}\p{N}_-]{1,20})/iu;
const NOT_NAMES = new Set(['a', 'an', 'the', 'me', 'it', 'one', 'him', 'her', 'please', 'pls', 'plz', 'villager', 'something', 'anything',
  'by', 'like', 'as', 'too', 'now', 'here', 'my', 'mine', 'that', 'this', 'what', 'whatever', 'un', 'una', 'come', 'per', 'favore',
  // named villagers are never villains (owner; 2026-11-04: "a villager named thief")
  // (2026-11-10: "call me maybe", "called out", "named after")
  'maybe', 'out', 'back', 'upon', 'when', 'if', 'so', 'for', 'to', 'in', 'on', 'and', 'or', 'but', 'not', 'your', 'his', 'their', 'our', 'after', 'because',
  'thief', 'robber', 'bandit', 'brigand', 'criminal', 'murderer', 'killer', 'villain', 'crook', 'outlaw', 'assassin', 'ladro', 'brigante',
  // no royal or noble title for a name (owner 2026-11-23: "i want to be called lord of potatoes" had named a villager Lord)
  'lord', 'lady', 'king', 'queen', 'prince', 'princess', 'duke', 'duchess', 'earl', 'count', 'countess', 'baron', 'baroness',
  'marquis', 'marquess', 'viscount', 'emperor', 'empress', 'monarch', 'sovereign', 'majesty', 'highness', 'royal', 'noble',
  'nobleman', 'noblewoman', 'tsar', 'czar', 'sultan', 'pharaoh', 'sire', 'sir', 'ser', 'dame', 're', 'regina', 'principe',
  'principessa', 'duca', 'duchessa', 'conte', 'contessa', 'barone', 'baronessa', 'marchese', 'imperatore', 'imperatrice', 'nobile']);

// owner 2026-11-20, the day 35 video: "Robin Hale is gonna be my villager's name" (the first word of one or two)
const NAME_BEFORE_RE = /\b([\p{L}][\p{L}\p{N}_-]{1,20})(?:\s+[\p{L}][\p{L}\p{N}_-]{1,20})?\s+(?:is|will be|shall be)\s+(?:(?:gonna|gona|going to)\s+be\s+)?my\s+villager?'?s?\s+name\b/iu;

/** A name the commenter asked for, or null. */
export function nameFromText(text) {
  const m = NAME_RE.exec(plainText(text)) || NAME_BEFORE_RE.exec(plainText(text));
  if (!m || NOT_NAMES.has(m[1].toLowerCase())) return null;
  return m[1].charAt(0).toUpperCase() + m[1].slice(1);
}
