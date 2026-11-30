export const GENERATION_REGIONS_KO: Record<number, string> = {
  1: '1세대 · 관동',
  2: '2세대 · 성도',
  3: '3세대 · 호연',
  4: '4세대 · 신오',
  5: '5세대 · 하나',
  6: '6세대 · 칼로스',
  7: '7세대 · 알로라',
  8: '8세대 · 가라르 / 히스이',
  9: '9세대 · 팔데아',
};

export const WEATHER_KO: Record<string, string> = {
  Clear: '맑음',
  Sunny: '쾌청',
  Rainy: '비',
  'Partly Cloudy': '약간 구름',
  Cloudy: '흐림',
  Windy: '강풍',
  Snow: '눈',
  Fog: '안개',
};

export const TIER_KO: Record<string, string> = {
  '1': '1성 레이드',
  '2': '2성 레이드',
  '3': '3성 레이드',
  '4': '4성 레이드',
  '5': '5성 전설 레이드',
  '6': '6성 엘리트/원시 레이드',
  ex: 'EX 레이드',
  mega: '메가 레이드',
  mega_legendary: '메가 전설 레이드',
};

// Verified Pokémon GO Dynamax & Gigantamax roster (based on released Max Battles)
export const DYNAMAX_POKEMON_IDS = new Set<number>([
  1, 2, 3, // Bulbasaur line
  4, 5, 6, // Charmander line
  7, 8, 9, // Squirtle line
  10, 11, 12, // Caterpie line
  66, 67, 68, // Machop line
  92, 93, 94, // Gastly line
  98, 99, // Krabby line
  113, 242, // Chansey / Blissey
  144, 145, 146, // Kanto Legendary Birds
  243, 244, 245, // Legendary Beasts
  374, 375, 376, // Beldum line
  529, 530, // Drilbur line
  615, // Cryogonal
  810, 811, 812, // Grookey line
  813, 814, 815, // Scorbunny line
  816, 817, 818, // Sobble line
  819, 820, // Skwovet line
  831, 832, // Wooloo line
  848, 849, // Toxel / Toxtricity
  870, // Falinks
]);

export const GIGANTAMAX_POKEMON_IDS = new Set<number>([
  3, // Venusaur
  6, // Charizard
  9, // Blastoise
  12, // Butterfree
  25, // Pikachu
  52, // Meowth
  68, // Machamp
  94, // Gengar
  99, // Kingler
  131, // Lapras
  143, // Snorlax
  569, // Garbodor
  812, // Rillaboom
  815, // Cinderace
  818, // Inteleon
  849, // Toxtricity
]);

// Comprehensive Korean translations for major Pokémon GO Fast & Charged Moves
export const MOVE_NAME_KO: Record<string, string> = {
  // Fast Moves
  'Tackle': '몸통박치기',
  'Quick Attack': '전광석화',
  'Scratch': '할퀴기',
  'Pound': '막치기',
  'Cut': '풀베기',
  'Vine Whip': '덩굴채찍',
  'Razor Leaf': '잎날가르기',
  'Bullet Seed': '기관총',
  'Magical Leaf': '매지컬리프',
  'Ember': '불꽃세례',
  'Fire Spin': '회오리불꽃',
  'Fire Fang': '불꽃엄니',
  'Incinerate': '불태우기',
  'Water Gun': '물대포',
  'Waterfall': '폭포오르기',
  'Bubble': '거품',
  'Splash': '튀어오르기',
  'Thunder Shock': '전기쇼크',
  'Spark': '스파크',
  'Volt Switch': '볼트체인지',
  'Charge Beam': '차지빔',
  'Thunder Fang': '번개엄니',
  'Powder Snow': '눈싸라기',
  'Frost Breath': '얼음숨결',
  'Ice Shard': '얼음뭉치',
  'Ice Fang': '얼음엄니',
  'Counter': '카운터',
  'Karate Chop': '태권당수',
  'Low Kick': '안다리걸기',
  'Rock Smash': '바위깨기',
  'Double Kick': '두번차기',
  'Force Palm': '발경',
  'Poison Jab': '독찌르기',
  'Acid': '용해액',
  'Poison Sting': '독침',
  'Mud Shot': '머드샷',
  'Mud-Slap': '진흙뿌리기',
  'Sand Attack': '모래뿌리기',
  'Wing Attack': '날개치기',
  'Air Slash': '에어슬래시',
  'Peck': '쪼기',
  'Gust': '바람일으키기',
  'Steel Wing': '강철날개',
  'Confusion': '염동력',
  'Psycho Cut': '사이코커터',
  'Extrasensory': '신통력',
  'Zen Headbutt': '사념의박치기',
  'Fury Cutter': '연속자르기',
  'Bug Bite': '벌레먹기',
  'Struggle Bug': '벌레의저항',
  'Infestation': '엉겨붙기',
  'Rock Throw': '돌떨구기',
  'Smack Down': '떨어뜨리기',
  'Rollout': '구르기',
  'Shadow Claw': '섀도클로',
  'Hex': '병상첨병',
  'Lick': '핥기',
  'Astonish': '놀래키기',
  'Dragon Tail': '드래곤테일',
  'Dragon Breath': '용의숨결',
  'Bite': '물기',
  'Snarl': '바크아웃',
  'Feint Attack': '속여때리기',
  'Sucker Punch': '기습',
  'Bullet Punch': '불릿펀치',
  'Metal Claw': '메탈클로',
  'Iron Tail': '아이언테일',
  'Metal Sound': '금속음',
  'Charm': '애교부리기',
  'Fairy Wind': '요정의바람',
  'Geomancy': '지오컨트롤',
  'Lock-On': '록온',
  'Hidden Power': '잠재파워',
  'Transform': '변신',
  'Present': '프레젠트',
  'Yawn': '하품',
  'Take Down': '돌진',
  'Psywave': '사이코웨이브',

  // Charged Moves
  'Hyper Beam': '파괴광선',
  'Giga Impact': '기가임팩트',
  'Body Slam': '누르기',
  'Return': '은혜갚기',
  'Frustration': '화풀이',
  'Last Resort': '뒀다쓰기',
  'Techno Blast': '테크노버스터',
  'Frenzy Plant': '하드플랜트',
  'Solar Beam': '솔라빔',
  'Power Whip': '파워휩',
  'Grass Knot': '풀묶기',
  'Leaf Blade': '리프블레이드',
  'Seed Bomb': '씨폭탄',
  'Petal Blizzard': '꽃보라',
  'Energy Ball': '에너지볼',
  'Blast Burn': '블러스트번',
  'Overheat': '오버히트',
  'Fire Blast': '불대문자',
  'Flamethrower': '화염방사',
  'Flare Blitz': '플레어드라이브',
  'Sacred Fire': '성스러운불꽃',
  'V-create': 'V제너레이트',
  'Fusion Flare': '크로스플레임',
  'Magma Storm': '마그마스톰',
  'Blaze Kick': '브레이즈킥',
  'Weather Ball': '웨더볼',
  'Hydro Cannon': '하이드로캐논',
  'Hydro Pump': '하이드로펌프',
  'Surf': '파도타기',
  'Origin Pulse': '근원의파동',
  'Aqua Tail': '아쿠아테일',
  'Crabhammer': '찝게햄머',
  'Liquidation': '아쿠아브레이크',
  'Scald': '열탕',
  'Muddy Water': '탁류',
  'Wild Charge': '와일드볼트',
  'Thunderbolt': '10만볼트',
  'Thunder': '번개',
  'Fusion Bolt': '크로스썬더',
  'Volt Tackle': '볼트태클',
  'Discharge': '방전',
  'Thunder Punch': '번개펀치',
  'Avalanche': '눈사태',
  'Ice Beam': '냉동빔',
  'Blizzard': '눈보라',
  'Glaciate': '얼다세계',
  'Icy Wind': '얼어붙은바람',
  'Ice Punch': '냉동펀치',
  'Triple Axel': '트리플악셀',
  'Aura Sphere': '파동탄',
  'Dynamic Punch': '폭발펀치',
  'Focus Blast': '기합구슬',
  'Close Combat': '인파이트',
  'Sacred Sword': '성스러운칼',
  'Superpower': '엄청난힘',
  'Cross Chop': '크로스촙',
  'Power-Up Punch': '그로우펀치',
  'Secret Sword': '신비의칼',
  'Sludge Bomb': '오물폭탄',
  'Sludge Wave': '오물웨이브',
  'Gunk Shot': '더스트슈트',
  'Cross Poison': '크로스포이즌',
  'Poison Fang': '독엄니',
  'Earthquake': '지진',
  'Earth Power': '대지의힘',
  'Precipice Blades': '단애의칼',
  'High Horsepower': '10만마력',
  'Drill Run': '드릴라이너',
  'Scorching Sands': '열사의대지',
  'Sand Tomb': '모래지옥',
  'Sky Attack': '불새',
  'Brave Bird': '브레이브버드',
  'Hurricane': '폭풍',
  'Dragon Ascent': '화룡점정',
  'Aeroblast': '에어로블라스트',
  'Oblivion Wing': '데스윙',
  'Fly': '공중날기',
  'Aerial Ace': '제비반환',
  'Psystrike': '사이코브레이크',
  'Psychic': '사이코키네시스',
  'Psyshock': '사이코쇼크',
  'Future Sight': '미래예지',
  'Mist Ball': '미스트볼',
  'Luster Purge': '라스트버지',
  'Megahorn': '메가혼',
  'Bug Buzz': '벌레의야단법석',
  'X-Scissor': '시저크로스',
  'Lunge': '덤벼들기',
  'Rock Wrecker': '암석포',
  'Rock Slide': '스톤샤워',
  'Stone Edge': '스톤에지',
  'Meteor Beam': '메테오빔',
  'Ancient Power': '원시의힘',
  'Shadow Ball': '섀도볼',
  'Shadow Force': '섀도다이브',
  'Poltergeist': '폴터가이스트',
  'Shadow Punch': '섀도펀치',
  'Moongeist Beam': '섀도레이',
  'Outrage': '역린',
  'Draco Meteor': '용성군',
  'Dragon Claw': '드래곤클로',
  'Breaking Swipe': '와이드브레이커',
  'Spacial Rend': '공간절단',
  'Roar of Time': '시간의포효',
  'Dragon Pulse': '용의파동',
  'Brutal Swing': '세차게휘두르기',
  'Foul Play': '속임수',
  'Dark Pulse': '악의파동',
  'Crunch': '깨물어부수기',
  'Payback': '보복',
  'Meteor Mash': '코멧펀치',
  'Flash Cannon': '러스터캐논',
  'Iron Head': '아이언헤드',
  'Heavy Slam': '헤비봄버',
  'Sunsteel Strike': '메테오드라이브',
  'Double Iron Bash': '더블펀처',
  'Behemoth Blade': '거수참',
  'Behemoth Bash': '거수탄',
  'Dazzling Gleam': '매지컬샤인',
  'Play Rough': '치근거리기',
  'Moonblast': '문포스',
  'Disarming Voice': '차밍보이스',
  'Nature\'s Madness': '자연의분노',
  'Razor Shell': '셸블레이드',
  'Night Slash': '깜짝베기',
  'Leaf Storm': '리프스톰',
};

export function translateMoveToKo(moveNameEn: string): string {
  return MOVE_NAME_KO[moveNameEn] || moveNameEn;
}
