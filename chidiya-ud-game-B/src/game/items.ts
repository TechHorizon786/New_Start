// ---------------------------------------------------------------------------
// Chidiya Ud! — bundled content schema (target: 180+ entries)
// 79 flying birds / insects / tricky flyers, 110 non-flying animals,
// including 30+ tricky cases (Penguin, Ostrich, Kiwi, Bat, Flying Fish...).
// In the native app these map to modular VO clips (vo_hi_bhains.ogg ...);
// the web build renders the same labels through the offline speech engine.
// ---------------------------------------------------------------------------

import type { GameItem, ItemCategory, ItemDifficulty, TextLang } from "./types";

type Raw = readonly [
  hi: string,
  hinglish: string,
  en: string,
  fly: 0 | 1,
  emoji: string,
  category?: ItemCategory,
  difficulty?: ItemDifficulty,
];

/** Funny callouts used when a player accidentally flies a non-flyer. */
export const SPECIAL_ROASTS: Record<string, Partial<Record<TextLang, string>>> = {
  Bhains: {
    hi: "अरे! भैंस कब से उड़ने लगी!",
    hinglish: "Arre! Bhains kab se udne lagi!",
    en: "Whoa! Since when do buffaloes fly?!",
  },
  Haathi: {
    hi: "हाथी उड़ा दिया? कानों से उड़ता है क्या!",
    hinglish: "Haathi uda diya? Kaanon se udta hai kya!",
    en: "You made an elephant fly?! Total Dumbo move!",
  },
  Bakri: {
    hi: "अरे बकरी! ये कौन सा नया पक्षी आ गया?",
    hinglish: "Arre Bakri! Ye kaun sa naya panchhi aa gaya?",
    en: "A flying goat? That's a brand-new bird!",
  },
  Gai: {
    hi: "गाय उड़ा दी? अब दूध के साथ पंख भी आएँगे!",
    hinglish: "Gai uda di? Ab doodh ke saath pankh bhi aayenge!",
    en: "The cow jumped over the... wait, no it didn't!",
  },
  Gadha: {
    hi: "गधे को उड़ा दिया? वो तो बस रांक सकता है!",
    hinglish: "Gadha uda diya? Wo to bas raank sakta hai!",
    en: "Donkeys can't fly — only bray!",
  },
  Penguin: {
    hi: "पेंगुइन उड़ता नहीं, बर्फ पर फिसलता है!",
    hinglish: "Penguin udta nahi, barf par fisalta hai!",
    en: "Penguins swim and slide — they don't fly!",
  },
  Shuturmurg: {
    hi: "शुतुरमुर्ग पंखों से नहीं, तेज़ टांगों से दौड़ता है!",
    hinglish: "Shuturmurg pankhon se nahi, tez taangon se bhagta hai!",
    en: "Ostriches run at 70 km/h — but never fly!",
  },
  Kiwi: {
    hi: "कीवी न तो फल है... न ही उड़ने वाला पक्षी!",
    hinglish: "Kiwi na fruit hai... na udne wala panchhi!",
    en: "The kiwi bird has tiny useless wings — no flight!",
  },
  Chamgadad: {
    hi: "चमगादड़ पक्षी नहीं, पर सच में उड़ता है!",
    hinglish: "Chamgadad panchhi nahi, par sach mein udta hai!",
    en: "Bats are mammals — and the only flying one!",
  },
  "Udne Wali Machhli": {
    hi: "उड़ने वाली मछली पानी से बाहर ग्लाइड करती है!",
    hinglish: "Udne wali machhli paani se bahar glide karti hai!",
    en: "Flying fish glide above the waves — lift that finger!",
  },
};

// ---------------------------------------------------------------- FLYING ----
const FLY_RAW: Raw[] = [
  // --- common birds ---
  ["चिड़िया", "Chidiya", "Sparrow", 1, "🐦", "bird", "easy"],
  ["तोता", "Tota", "Parrot", 1, "🦜", "bird", "easy"],
  ["कौआ", "Kauwa", "Crow", 1, "🐦‍⬛", "bird", "easy"],
  ["कबूतर", "Kabootar", "Pigeon", 1, "🕊️", "bird", "easy"],
  ["मोर", "Mor", "Peacock", 1, "🦚", "bird", "tricky"],
  ["बुलबुल", "Bulbul", "Bulbul", 1, "🐦", "bird", "easy"],
  ["मैना", "Maina", "Myna", 1, "🐦", "bird", "easy"],
  ["उल्लू", "Ullu", "Owl", 1, "🦉", "bird", "easy"],
  ["गरुड़", "Garud", "Eagle", 1, "🦅", "bird", "easy"],
  ["चील", "Cheel", "Black Kite", 1, "🦅", "bird", "medium"],
  ["बाज़", "Baaz", "Falcon", 1, "🦅", "bird", "medium"],
  ["टिटहरी", "Titahri", "Lapwing", 1, "🐦", "bird", "medium"],
  ["बगुला", "Bagula", "Heron", 1, "🐦", "bird", "medium"],
  ["हंस", "Hans", "Swan", 1, "🦢", "bird", "easy"],
  ["बत्तख", "Battakh", "Duck", 1, "🦆", "bird", "tricky"],
  ["मुर्गा", "Murga", "Rooster", 1, "🐓", "bird", "tricky"],
  ["मुर्गी", "Murghi", "Hen", 1, "🐔", "bird", "tricky"],
  ["तीतर", "Teetar", "Partridge", 1, "🐦", "bird", "medium"],
  ["बटेर", "Bater", "Quail", 1, "🐤", "bird", "medium"],
  ["कोयल", "Koyal", "Koel", 1, "🐦", "bird", "medium"],
  ["पपीहा", "Papiha", "Papiha", 1, "🐦", "bird", "medium"],
  ["नीलकंठ", "Neelkanth", "Indian Roller", 1, "🐦", "bird", "medium"],
  ["कठफोड़वा", "Kathphodwa", "Woodpecker", 1, "🐦", "bird", "medium"],
  ["मछरंगा", "MachhRanga", "Kingfisher", 1, "🐦", "bird", "medium"],
  ["सारस", "Saras", "Crane", 1, "🦢", "bird", "medium"],
  ["फ्लेमिंगो", "Flamingo", "Flamingo", 1, "🦩", "bird", "easy"],
  ["पेलिकन", "Pelican", "Pelican", 1, "🐦", "bird", "medium"],
  ["सीगल", "Seagull", "Seagull", 1, "🕊️", "bird", "medium"],
  ["गिद्ध", "Giddh", "Vulture", 1, "🦅", "bird", "medium"],
  ["हमिंगबर्ड", "Hummingbird", "Hummingbird", 1, "🐦", "bird", "medium"],
  ["मैकॉ", "Macaw", "Macaw", 1, "🦜", "bird", "medium"],
  ["कॉकटू", "Cockatoo", "Cockatoo", 1, "🦜", "bird", "medium"],
  ["टूकेन", "Toucan", "Toucan", 1, "🦜", "bird", "medium"],
  ["अल्बाट्रॉस", "Albatross", "Albatross", 1, "🕊️", "bird", "medium"],
  ["बया", "Baya", "Weaver Bird", 1, "🐦", "bird", "medium"],
  ["मुनिया", "Munia", "Munia", 1, "🐦", "bird", "easy"],
  ["हुदहुद", "Hudhud", "Hoopoe", 1, "🐦", "bird", "medium"],
  ["पीलक", "Pilak", "Golden Oriole", 1, "🐦", "bird", "medium"],
  ["ड्रोंगो", "Drongo", "Drongo", 1, "🐦", "bird", "medium"],
  ["राजहंस", "Rajhans", "Greylag Goose", 1, "🦆", "bird", "tricky"],
  ["चकोर", "Chakord", "Chukar Partridge", 1, "🐦", "bird", "medium"],
  ["हरियल", "Hariyal", "Green Pigeon", 1, "🕊️", "bird", "medium"],
  ["चुग्गड़", "Chughad", "Horned Owl", 1, "🦉", "bird", "medium"],
  ["मछलीगर", "Machhligar", "Osprey", 1, "🦅", "bird", "medium"],
  ["शाहीन", "Shaheen", "Shaheen Falcon", 1, "🦅", "bird", "tricky"],
  ["धनेश", "Dhanesh", "Hornbill", 1, "🐦", "bird", "medium"],
  ["सूर्यपक्षी", "SurayPakshi", "Sunbird", 1, "🐦", "bird", "medium"],
  ["दूधराज", "Dudhraj", "Paradise Flycatcher", 1, "🐦", "bird", "tricky"],
  ["जलकौवा", "Jalkauwa", "Cormorant", 1, "🦆", "bird", "medium"],
  ["राजबक", "Rajbak", "Painted Stork", 1, "🦩", "bird", "medium"],
  ["चम्मचचोंच", "ChammachChonch", "Spoonbill", 1, "🦩", "bird", "medium"],
  ["गौरैया", "Gauraiya", "House Sparrow", 1, "🐦", "bird", "easy"],
  ["सफेद कबूतर", "Safed Kabootar", "White Dove", 1, "🕊️", "bird", "easy"],
  ["लवबर्ड", "Lovebird", "Lovebird", 1, "🦜", "bird", "medium"],
  ["ग्रे तोता", "Grey Tota", "African Grey Parrot", 1, "🦜", "bird", "medium"],
  ["मोनार्क तितली", "Monarch Titli", "Monarch Butterfly", 1, "🦋", "insect", "medium"],
  ["सफेद उल्लू", "Safed Ullu", "Barn Owl", 1, "🦉", "bird", "medium"],
  ["समुद्री चील", "Samudri Cheel", "Sea Eagle", 1, "🦅", "bird", "medium"],
  ["फल चमगादड़", "Fruit Chamgadad", "Fruit Bat", 1, "🦇", "tricky", "tricky"],

  // --- flying insects ---
  ["तितली", "Titli", "Butterfly", 1, "🦋", "insect", "easy"],
  ["मच्छर", "Machhar", "Mosquito", 1, "🦟", "insect", "easy"],
  ["मक्खी", "Makhi", "Housefly", 1, "🪰", "insect", "easy"],
  ["मधुमक्खी", "Madhumakhi", "Honey Bee", 1, "🐝", "insect", "easy"],
  ["भंवरा", "Bhanvara", "Bumblebee", 1, "🐝", "insect", "tricky"],
  ["पतंगा", "Patanga", "Moth", 1, "🦋", "insect", "medium"],
  ["टिड्डा", "Tidda", "Locust", 1, "🦗", "insect", "tricky"],
  ["जुगनू", "Jugnu", "Firefly", 1, "✨", "insect", "easy"],
  ["व्याधपतंगा", "VyadhPatanga", "Dragonfly", 1, "🦗", "insect", "medium"],
  ["लेडीबग", "Ladybug", "Ladybird Beetle", 1, "🐞", "insect", "easy"],
  ["झींगुर", "Jheengar", "Cricket", 1, "🦗", "insect", "easy"],
  ["ततैया", "Tataiwa", "Wasp", 1, "🐝", "insect", "medium"],
  ["बर्र", "Barre", "Hornet", 1, "🐝", "insect", "medium"],
  ["नीली मक्खी", "Neeli Makhi", "Bluebottle Fly", 1, "🪰", "insect", "medium"],

  // --- tricky flyers (actually can fly) ---
  ["चमगादड़", "Chamgadad", "Bat", 1, "🦇", "tricky", "tricky"],
  ["उड़ने वाली मछली", "Udne Wali Machhli", "Flying Fish", 1, "🐟", "aquatic", "tricky"],
  ["उड़ने वाली गिलहरी", "Udne Wali Gilhari", "Flying Squirrel", 1, "🐿️", "tricky", "tricky"],
  ["प्टेरोडैक्टिल", "Pterodactyl", "Pterodactyl", 1, "🐉", "tricky", "tricky"],
  ["उड़ने वाला साँप", "Flying Snake", "Gliding Snake", 1, "🐍", "tricky", "tricky"],
  ["उड़ने वाला मेंढक", "Flying Frog", "Gliding Frog", 1, "🐸", "tricky", "tricky"],
  ["उड़ने वाली छिपकली", "Flying Lizard", "Draco Lizard", 1, "🦎", "tricky", "tricky"],
  ["उड़ने वाला लेमर", "Flying Lemur", "Colugo", 1, "🐒", "tricky", "tricky"],
];

// ----------------------------------------------------------------- NO FLY ----
const NOFLY_RAW: Raw[] = [
  // --- farm & home animals ---
  ["भैंस", "Bhains", "Buffalo", 0, "🐃", "animal", "easy"],
  ["गाय", "Gai", "Cow", 0, "🐄", "animal", "easy"],
  ["बैल", "Bail", "Ox", 0, "🐂", "animal", "easy"],
  ["बकरी", "Bakri", "Goat", 0, "🐐", "animal", "easy"],
  ["भेड़", "Bhed", "Sheep", 0, "🐑", "animal", "easy"],
  ["घोड़ा", "Ghoda", "Horse", 0, "🐴", "animal", "easy"],
  ["गधा", "Gadha", "Donkey", 0, "🫏", "animal", "easy"],
  ["खच्चर", "Khachchar", "Mule", 0, "🐎", "animal", "medium"],
  ["सूअर", "Suar", "Pig", 0, "🐷", "animal", "easy"],
  ["कुत्ता", "Kutta", "Dog", 0, "🐶", "animal", "easy"],
  ["बिल्ली", "Billi", "Cat", 0, "🐱", "animal", "easy"],
  ["खरगोश", "Khargosh", "Rabbit", 0, "🐰", "animal", "easy"],
  ["चूहा", "Chuha", "Rat", 0, "🐀", "animal", "easy"],
  ["हैम्स्टर", "Hamster", "Hamster", 0, "🐹", "animal", "easy"],
  ["गिनी पिग", "Guinea Pig", "Guinea Pig", 0, "🐹", "animal", "easy"],

  // --- wild mammals ---
  ["हाथी", "Haathi", "Elephant", 0, "🐘", "animal", "easy"],
  ["शेर", "Sher", "Lion", 0, "🦁", "animal", "easy"],
  ["बाघ", "Bagh", "Tiger", 0, "🐯", "animal", "easy"],
  ["चीता", "Cheetah", "Cheetah", 0, "🐆", "animal", "medium"],
  ["तेंदुआ", "Tendua", "Leopard", 0, "🐆", "animal", "medium"],
  ["भालू", "Bhaloo", "Bear", 0, "🐻", "animal", "easy"],
  ["ध्रुवीय भालू", "Polar Bhaloo", "Polar Bear", 0, "🐻‍❄️", "animal", "medium"],
  ["पांडा", "Panda", "Panda", 0, "🐼", "animal", "easy"],
  ["बंदर", "Bandar", "Monkey", 0, "🐵", "animal", "easy"],
  ["लंगूर", "Langoor", "Langur", 0, "🐒", "animal", "medium"],
  ["गोरिल्ला", "Gorilla", "Gorilla", 0, "🦍", "animal", "medium"],
  ["चिंपैंजी", "Chimpanzee", "Chimpanzee", 0, "🐒", "animal", "medium"],
  ["गेंडा", "Genda", "Rhinoceros", 0, "🦏", "animal", "easy"],
  ["दरियाई घोड़ा", "Dariyai Ghoda", "Hippopotamus", 0, "🦛", "animal", "medium"],
  ["जिराफ़", "Jiraf", "Giraffe", 0, "🦒", "animal", "easy"],
  ["ज़ेबरा", "Zebra", "Zebra", 0, "🦓", "animal", "easy"],
  ["हिरन", "Hiran", "Deer", 0, "🦌", "animal", "easy"],
  ["चीतल", "Cheetal", "Spotted Deer", 0, "🦌", "animal", "medium"],
  ["बारहसिंगा", "Barahsingha", "Swamp Deer", 0, "🦌", "animal", "medium"],
  ["कृष्णमृग", "Krishnamrig", "Blackbuck", 0, "🦌", "animal", "medium"],
  ["नीलगाय", "Nilgai", "Nilgai Antelope", 0, "🐃", "animal", "medium"],
  ["ऊँट", "Oont", "Camel", 0, "🐪", "animal", "easy"],
  ["लामा", "Llama", "Llama", 0, "🦙", "animal", "medium"],
  ["कंगारू", "Kangaroo", "Kangaroo", 0, "🦘", "animal", "easy"],
  ["कोआला", "Koala", "Koala", 0, "🐨", "animal", "easy"],
  ["गिलहरी", "Gilhari", "Squirrel", 0, "🐿️", "animal", "easy"],
  ["साही", "Sahi", "Porcupine", 0, "🦔", "animal", "medium"],
  ["ऊदबिलाव", "Oodbilav", "Otter", 0, "🦦", "animal", "medium"],
  ["नेवला", "Newla", "Mongoose", 0, "🐾", "animal", "medium"],
  ["सियार", "Siyar", "Jackal", 0, "🐺", "animal", "medium"],
  ["लोमड़ी", "Lomdi", "Fox", 0, "🦊", "animal", "easy"],
  ["भेड़िया", "Bhediya", "Wolf", 0, "🐺", "animal", "medium"],
  ["लकड़बग्घा", "Lakadbaggha", "Hyena", 0, "🐾", "animal", "medium"],
  ["जंगली सूअर", "Jangli Suar", "Wild Boar", 0, "🐗", "animal", "medium"],
  ["बाइसन", "Bison", "Bison", 0, "🦬", "animal", "medium"],
  ["याक", "Yak", "Yak", 0, "🐃", "animal", "medium"],

  // --- reptiles & amphibians ---
  ["साँप", "Sanp", "Snake", 0, "🐍", "animal", "easy"],
  ["नाग", "Nag", "Cobra", 0, "🐍", "animal", "medium"],
  ["अजगर", "Azgar", "Python", 0, "🐍", "animal", "medium"],
  ["किंग कोबरा", "King Cobra", "King Cobra", 0, "🐍", "tricky", "tricky"],
  ["वाइपर", "Viper", "Viper Snake", 0, "🐍", "animal", "tricky"],
  ["गिरगिट", "Girgit", "Chameleon", 0, "🦎", "animal", "easy"],
  ["छिपकली", "Chipkali", "Lizard", 0, "🦎", "animal", "easy"],
  ["इगुआना", "Iguana", "Iguana", 0, "🦎", "animal", "medium"],
  ["कोमोडो ड्रैगन", "Komodo", "Komodo Dragon", 0, "🦎", "tricky", "tricky"],
  ["मगरमच्छ", "Magarmach", "Crocodile", 0, "🐊", "animal", "easy"],
  ["घड़ियाल", "Ghadiyal", "Gharial", 0, "🐊", "animal", "medium"],
  ["कछुआ", "Kachhua", "Turtle", 0, "🐢", "animal", "easy"],
  ["समुद्री कछुआ", "Samudri Kachhua", "Sea Turtle", 0, "🐢", "animal", "medium"],
  ["मेंढक", "Medhak", "Frog", 0, "🐸", "animal", "easy"],
  ["ज़हरीला मेंढक", "Zehrila Medhak", "Poison Dart Frog", 0, "🐸", "animal", "medium"],
  ["सैलामैंडर", "Salamander", "Salamander", 0, "🦎", "animal", "medium"],

  // --- dinosaurs (fun, definitely grounded) ---
  ["टी-रेक्स", "T-Rex", "T-Rex Dinosaur", 0, "🦖", "animal", "easy"],
  ["स्टेगोसॉरस", "Stegosaurus", "Stegosaurus", 0, "🦕", "animal", "medium"],
  ["ट्राइसेराटॉप्स", "Triceratops", "Triceratops", 0, "🦕", "animal", "medium"],

  // --- water creatures ---
  ["मछली", "Machhli", "Fish", 0, "🐟", "aquatic", "easy"],
  ["सुनहरी मछली", "Sunahri Machhli", "Goldfish", 0, "🐠", "aquatic", "easy"],
  ["क्लाउनफ़िश", "Clownfish", "Clownfish", 0, "🐠", "aquatic", "medium"],
  ["शार्क", "Shark", "Shark", 0, "🦈", "aquatic", "easy"],
  ["पिरान्हा", "Piranha", "Piranha", 0, "🐟", "aquatic", "medium"],
  ["व्हेल", "Whale", "Whale", 0, "🐳", "aquatic", "easy"],
  ["नीली व्हेल", "Neeli Whale", "Blue Whale", 0, "🐋", "aquatic", "medium"],
  ["डॉल्फ़िन", "Dolphin", "Dolphin", 0, "🐬", "aquatic", "easy"],
  ["ओर्का", "Orca", "Orca Killer Whale", 0, "🐬", "tricky", "tricky"],
  ["ऑक्टोपस", "Octopus", "Octopus", 0, "🐙", "aquatic", "easy"],
  ["केकड़ा", "Kekda", "Crab", 0, "🦀", "aquatic", "easy"],
  ["झींगा", "Jheenga", "Prawn", 0, "🦐", "aquatic", "easy"],
  ["लॉबस्टर", "Lobster", "Lobster", 0, "🦞", "aquatic", "medium"],
  ["जेलीफ़िश", "Jellyfish", "Jellyfish", 0, "🪼", "aquatic", "medium"],
  ["स्टारफिश", "Starfish", "Starfish", 0, "⭐", "aquatic", "medium"],
  ["समुद्री घोड़ा", "Samudri Ghoda", "Seahorse", 0, "🐠", "aquatic", "medium"],
  ["सील", "Seal", "Seal", 0, "🦭", "aquatic", "medium"],
  ["समुद्री शेर", "Samudri Sher", "Sea Lion", 0, "🦭", "aquatic", "medium"],
  ["वालरस", "Walrus", "Walrus", 0, "🦭", "aquatic", "medium"],
  ["डुगोंग", "Dugong", "Dugong", 0, "🐳", "aquatic", "medium"],
  ["इलेक्ट्रिक ईल", "Electric Eel", "Electric Eel", 0, "🐟", "aquatic", "tricky"],

  // --- creeping crawling non-flyers ---
  ["मकड़ी", "Makdi", "Spider", 0, "🕷️", "insect", "easy"],
  ["बिच्छू", "Bichhu", "Scorpion", 0, "🦂", "insect", "easy"],
  ["कनखजूरा", "Kankhajura", "Centipede", 0, "🐛", "insect", "medium"],
  ["घोंघा", "Ghongha", "Snail", 0, "🐌", "insect", "easy"],
  ["केंचुआ", "Kenchua", "Earthworm", 0, "🪱", "insect", "easy"],
  ["चींटी", "Cheenti", "Ant", 0, "🐜", "insect", "easy"],
  ["दीमक", "Deemak", "Termite", 0, "🐜", "insect", "medium"],
  ["खटमल", "Khatmal", "Bed Bug", 0, "🐛", "insect", "medium"],
  ["जोंक", "Jonk", "Leech", 0, "🪱", "insect", "medium"],
  ["पिस्सू", "Pissoo", "Flea", 0, "🐜", "insect", "medium"],

  // --- famous flightless tricky birds ---
  ["पेंगुइन", "Penguin", "Penguin", 0, "🐧", "tricky", "tricky"],
  ["शुतुरमुर्ग", "Shuturmurg", "Ostrich", 0, "🦤", "tricky", "tricky"],
  ["कीवी", "Kiwi", "Kiwi Bird", 0, "🥝", "tricky", "tricky"],
  ["एमू", "Emu", "Emu", 0, "🦤", "tricky", "tricky"],
  ["रिया", "Rhea", "Rhea", 0, "🦤", "tricky", "tricky"],
  ["कैसोवेरी", "Cassowary", "Cassowary", 0, "🦤", "tricky", "tricky"],
  ["डोडो", "Dodo", "Dodo", 0, "🦤", "tricky", "tricky"],
  ["टर्की", "Turkey", "Turkey", 0, "🦃", "tricky", "tricky"],
];

const RAW: Raw[] = [...FLY_RAW, ...NOFLY_RAW];

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "item"
  );
}

function makeItem(r: Raw, i: number): GameItem {
  const [hi, hinglish, en, fly, emoji, category, difficulty] = r;
  return {
    id: `${slugify(hinglish)}_${String(i).padStart(2, "0")}`,
    category: category ?? (fly === 1 ? "bird" : "animal"),
    canFly: fly === 1,
    difficulty: difficulty ?? "easy",
    emoji,
    labels: { hi, hinglish, en },
    roast: SPECIAL_ROASTS[hinglish],
  };
}

export const ITEMS: GameItem[] = RAW.map(makeItem);

/** Heavy ground animals used by the rhythm-bait trap logic. */
export const HEAVY_BAIT_NAMES = new Set<string>([
  "Bhains",
  "Gai",
  "Bail",
  "Bakri",
  "Bhed",
  "Ghoda",
  "Gadha",
  "Khachchar",
  "Suar",
  "Haathi",
  "Genda",
  "Jiraf",
  "Oont",
  "Nilgai",
  "Krishnamrig",
  "Bhaloo",
]);

export const HEAVY_BAIT_ITEMS: GameItem[] = ITEMS.filter(
  (it) => !it.canFly && HEAVY_BAIT_NAMES.has(it.labels.hinglish),
);

export function getItemById(id: string): GameItem | undefined {
  return ITEMS.find((it) => it.id === id);
}
