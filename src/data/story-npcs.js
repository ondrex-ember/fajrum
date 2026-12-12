// Pozdní příběhová linka Části 1: hajný a panský písař (Klíč 2 stěhování hutě, spec claude/part2-estate-spec.md §12).
// VŠECHNA ČÍSLA JSOU NEKALIBROVANÝ PLACEHOLDER (čeká na pozdní save). Texty a jména postav jsou placeholder k ověření s tátou (spec §15).
// Jen obsah, žádná logika: core/story.js čte prahy odtud. Peníze v krejcarech (1 zl = 100 kr). Master pro nové mechaniky je Android; formát je přenositelný do content/STORY_NPCS.json.
const STORY_NPCS={
  rules:{
    hajny:{
      appearTier:2,          // hajný se ohlásí od tieru (bot tier 2 nedosáhl, proto spíš pozdě; snížit podle pozdního savu)
      appearSeason:4,        // a nejdřív od sezóny
      hireCost:1800,         // jednorázově, 18 zl (spec §4: nábor NPC kolem 18 zl); bez mzdy, bez místa v partě
      gapMonths:[6,12]       // měsíců od najmutí do lv2 a od lv2 do lv3 (znalosti 3 = podmínka Klíče 2)
    },
    pisar:{
      listinaFee:3000        // poplatek za listinu o přesunu, 30 zl
    },
    move:{                   // Klíč 1 (tlak): stojící les ≤ ratio × forestMax v `streak` po sobě jdoucích meziobdobích,
      ratio:0.25,            // nebo strop `cap` parcel a nouzové dřevo ≥ `emergBuys`× za sezónu
      streak:2,
      cap:200,
      emergBuys:3,
      buyoutA:90000,         // odkup (a) ≈ 900 zl (kr); jen pro odhad nákladu cesty (zatím se nikde neplatí)
      costShare:[0.4,0.6]    // placeholder: náklad cesty a stavby nové hutě = 40–60 % odkupu (a), čeká na kalibraci
    }
  },
  npcs:{
    hajny:{emoji:"🪓",portrait:null,name:"",role_cs:"Hajný",role_en:"Forester",
      bio_cs:"Hlídá panský les a zná i ty kouty, kam se sekera ještě nedostala. Ví, kde les dorůstá a kde ho ničí pastva.",
      bio_en:"He watches the lord's forest and knows even the corners the axe has not reached. He knows where the wood regrows and where grazing destroys it.",
      lv_cs:["Neznámý","Zná hvozd","Zná i okolní lesy","Zná lokality za horami"],
      lv_en:["Unknown","Knows the wood","Knows the neighbouring forests","Knows places beyond the hills"]},
    pisar:{emoji:"🖋️",portrait:null,name:"",role_cs:"Panský písař",role_en:"Manorial clerk",
      bio_cs:"Vede účty a listiny panství. Bez jeho pečeti se žádná huť nepohne ani o sáh.",
      bio_en:"He keeps the estate's accounts and charters. Without his seal no glasshouse moves even a fathom."}
  },
  patrons:{
    church:{emoji:"🕊️",cs:"církev",en:"the Church"},
    noble:{emoji:"⚔️",cs:"šlechta",en:"the nobility"},
    trade:{emoji:"🌍",cs:"obchod",en:"the trade"}
  },
  steps:{
    hajny_arrive:{npc:"hajny",
      cs:"U vrat stojí muž s puškou přes rameno. „Jsem hajný z panského lesa. Slyšel jsem, že ti hvozd řídne. Znám okolí a vím, kde les ještě roste. Půjdu ti na ruku za {cost}, jen mi musíš věřit.“",
      en:"A man with a gun over his shoulder stands at the gate. \"I am the forester of the lord's wood. I hear your wood is thinning. I know the land and where the forest still grows. I will help you for {cost}, but you must trust me.\"",
      cta_cs:"Najmout hajného ({cost})",cta_en:"Hire the forester ({cost})",
      hint_cs:"Chybí peníze.",hint_en:"Not enough coin."},
    hajny_lv2:{npc:"hajny",
      cs:"Hajný tě vzal do lesa. Ukázal ti, kde se les obnovuje sám a kde ho hubí pastva. „Sázej tam, kde stál starý les, a nech mlází odrůst. Sekera sama nestačí.“",
      en:"The forester took you into the wood. He showed you where the forest renews itself and where grazing kills it. \"Plant where the old wood stood and let the saplings grow. The axe alone is not enough.\"",
      cta_cs:"Vyslechnout hajného",cta_en:"Hear the forester out"},
    hajny_lv3:{npc:"hajny",
      cs:"Hajný se k tobě po večeři nakloní. „Znám cesty za hory, k lesům, kam sekera ještě nedošla. Až přijde čas hvozd opustit, povedu tě.“",
      en:"After supper the forester leans towards you. \"I know the paths beyond the hills, to forests the axe has not yet reached. When the time comes to leave this wood, I will lead you.\"",
      cta_cs:"Vyslechnout hajného",cta_en:"Hear the forester out"},
    pisar_intro:{npc:"pisar",
      cs:"Panský písař sedí nad knihami. „Listinu o přesunu hutě nevydává hospodářský úřad, ale patron, a já k ní přikládám pečeť. Splň zakázku pro církev, šlechtu nebo obchod a přijď.“",
      en:"The manorial clerk sits over his ledgers. \"A charter to move a glasshouse is not issued by the estate office but by a patron, and I add the seal. Fulfil a commission for the Church, the nobility or the trade, then come to me.\"",
      cta_cs:"Pozdravit písaře",cta_en:"Greet the clerk"},
    pisar_listina:{npc:"pisar",
      cs:"Písař listuje v knize. „Tvé zakázky se splnily. Mohu vystavit listinu o přesunu hutě na jméno jednoho patrona. Poplatek je {fee}. Rozmysli si to: patron určí, odkud se bude začínat jinde.“",
      en:"The clerk leafs through his book. \"Your commissions are fulfilled. I can issue a charter to move the glasshouse in the name of one patron. The fee is {fee}. Choose well: the patron decides where you start anew.\"",
      cta_cs:"Listina: {patron} ({fee})",cta_en:"Charter: {patron} ({fee})",
      hint_cs:"Chybí peníze.",hint_en:"Not enough coin."}
  },
  ui:{
    title_cs:"Cesta hutě",title_en:"The glasshouse's road",
    key1_cs:"Tlak (Klíč 1)",key1_en:"Pressure (Key 1)",
    key2_cs:"Schopnost (Klíč 2)",key2_en:"Ability (Key 2)"
  }
};
