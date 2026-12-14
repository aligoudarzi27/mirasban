import { deriveRegionsFromRegistry } from './siteRegistry';
import {
  BlockId,
  ClimatePhase,
  DamagedBlockMeta,
  DayPhase,
  DiscoveryPoint,
  EarthenCoatStatus,
  EncyclopediaEntry,
  HeritageZoneProfile,
  InfoPlaqueDef,
  ItemId,
  MissionDef,
  NPCDef,
  NPCId,
  RegionDef,
  RegionId,
  SettlementBuildingDef,
  SettlementBuildingId,
  SettlementBuildingState,
  SettlementProductivity,
} from '../types/game';

export const REGIONS: RegionDef[] = deriveRegionsFromRegistry();

export const PERSEPOLIS_DRAINAGE_CONFIG = {
  challengeId: 'persepolis_drainage',
  titleFa: 'شبکه آبروهای سنگی صفه تخت جمشید',
  benchPos: { x: 49.5, y: 9, z: -26 },
  siltNodes: [
    { key: '51,8,-28', x: 51, y: 8, z: -28, labelFa: 'حوضچه رسوب‌گیر بالایی' },
    { key: '51,8,-24', x: 51, y: 8, z: -24, labelFa: 'مسیر آبروی پایینی' },
  ],
  liningSlot: { key: '51,7,-26', x: 51, y: 7, z: -26, labelFa: 'کف‌فرش سنگی آبرو' },
  validLiningBlocks: ['achaemenid_stone', 'sandstone', 'marble', 'raw_stone'] as BlockId[],
  puddleCoords: [
    { x: 50, y: 8, z: -30 },
    { x: 52, y: 8, z: -30 },
  ],
  channelZs: [-29, -28, -27, -26, -25, -24, -23, -22],
  channelX: 51,
  channelY: 8,
  spoutWaterfall: [
    { x: 51, y: 7, z: -21 },
    { x: 51, y: 6, z: -21 },
    { x: 51, y: 5, z: -21 },
    { x: 51, y: 4, z: -21 },
    { x: 51, y: 3, z: -20 },
  ],
};

export const SETTLEMENT_BUILDINGS: SettlementBuildingDef[] = [
  {
    id: 'workshop',
    nameFa: 'کارگاه ساخت‌وساز',
    roleFa: 'مرکز تولید ابزار، آجر پخته و کاشی فیروزه‌ای',
    benefitFa: 'دستورهای ساخت کاشی فیروزه‌ای و نقش‌برجسته ایرانی را باز می‌کند.',
    plotCenter: { x: -12, z: -8 },
    baseCost: [
      { itemId: 'wood', qty: 6 },
      { itemId: 'raw_stone', qty: 6 },
    ],
  },
  {
    id: 'storage',
    nameFa: 'انبار منابع آبادی',
    roleFa: 'نگهداری مصالح، چوب، خشت و ذخایر آب و خوراک',
    benefitFa: 'با هر سطح، ذخیره خودکار مصالح پایه و پاداش گردآوری را افزایش می‌دهد.',
    plotCenter: { x: -12, z: 4 },
    baseCost: [
      { itemId: 'mud_brick', qty: 8 },
      { itemId: 'wood', qty: 4 },
    ],
  },
  {
    id: 'archaeology_center',
    nameFa: 'مرکز باستان‌شناسی',
    roleFa: 'مستندسازی کاوش‌ها و بررسی یافته‌های سفالی',
    benefitFa: 'امتیاز میراث و پاداش کاوش‌های باستانی را افزایش می‌دهد.',
    plotCenter: { x: 12, z: -8 },
    baseCost: [
      { itemId: 'achaemenid_stone', qty: 6 },
      { itemId: 'sandstone', qty: 6 },
    ],
  },
  {
    id: 'restoration_workshop',
    nameFa: 'کارگاه مرمت',
    roleFa: 'آماده‌سازی ملات حفاظتی و بازسازی آثار آسیب‌دیده',
    benefitFa: 'بسته‌های مرمت رایگان به ازای ارتقا ارائه می‌دهد و سرعت مرمت را بالا می‌برد.',
    plotCenter: { x: 12, z: 4 },
    baseCost: [
      { itemId: 'traditional_brick', qty: 6 },
      { itemId: 'clay', qty: 6 },
    ],
  },
  {
    id: 'research_center',
    nameFa: 'مرکز پژوهش و اسناد',
    roleFa: 'تدوین دانشنامه میراث و بررسی کتیبه‌های تاریخی',
    benefitFa: 'فصل‌های پژوهش را گسترش می‌دهد و سفر به مناطق تازه را هموار می‌سازد.',
    plotCenter: { x: -4, z: -13 },
    baseCost: [
      { itemId: 'traditional_brick', qty: 6 },
      { itemId: 'turquoise_tile', qty: 3 },
    ],
  },
  {
    id: 'marketplace',
    nameFa: 'بازارچه میراث',
    roleFa: 'محل دادوستد مصالح ساختمانی، ابزار و کالاها با بازرگان',
    benefitFa: 'قیمت خرید کالاها را کاهش می‌دهد و سکه مازاد می‌آفریند.',
    plotCenter: { x: 5, z: -13 },
    baseCost: [
      { itemId: 'mud_brick', qty: 6 },
      { itemId: 'wood', qty: 6 },
    ],
  },
  {
    id: 'residential',
    nameFa: 'سرای کارشناسان (مسکونی)',
    roleFa: 'اقامتگاه استادکاران، پژوهشگران و تیم مرمت آبادی',
    benefitFa: 'ظرفیت پذیرش و فعالیت کارشناسان متخصص را در آبادی افزایش می‌دهد.',
    plotCenter: { x: 0, z: 13 },
    baseCost: [
      { itemId: 'mud_brick', qty: 8 },
      { itemId: 'traditional_brick', qty: 4 },
    ],
  },
];

export const NPCS: NPCDef[] = [
  {
    id: 'archaeologist',
    nameFa: 'دکتر مهرداد فرهمند',
    roleFa: 'باستان‌شناس',
    greetingFa:
      'درود بر شما میراث‌بان گرامی! ما در این پایگاه بر مستندسازی علمی تخت جمشید و آموزش حفاظت از لایه‌های تاریخی کار می‌کنیم.',
    hintsFa: [
      'در دامنه تخت جمشید، نزدیک دروازه ملل و محوطه کاخ آپادانا نقاط کاوش علامت‌گذاری‌شده وجود دارد.',
      'به یاد داشته باشید که بلوک‌های اصلی آثار تاریخی تحت حفاظت هستند و نباید تخریب شوند.',
    ],
    homePos: { x: 5, y: 4, z: 3 },
    patrolRadius: 3.5,
    shirtColor: 0x8f6b47,
    hatColor: 0xd9c298,
    accentColor: 0x129490,
    actionType: 'missions',
    actionLabelFa: 'بررسی مأموریت‌های کاوش',
  },
  {
    id: 'restorer',
    nameFa: 'استاد شیرین کاشانی',
    roleFa: 'مرمت‌گر',
    greetingFa:
      'مرمت اصولی یعنی مستندنگاری علمی پیش از مداخله و حفظ اصالت مصالح! پیش از ترمیم هر قطعه آسیب‌دیده، ابتدا با حالت مستندنگاری (کلید C) آسیب را بررسی و ثبت کنید و سپس مصالح سازگار همان دوره را به کار ببرید.',
    hintsFa: [
      'گام ۱: کلید C (یا دکمه مستندنگاری) را فعال کنید و روی بلوک آسیب‌دیده کلیک یا E بزنید تا آسیب در دفترچه ثبت شود.',
      'گام ۲: از نوار ابزار پایین مصالح بومی متناسب (سنگ هخامنشی، نقش‌برجسته ایرانی یا بسته مرمت) را برگزینید و مرمت را انجام دهید.',
      'گام ۳: وضعیت قطعات پایش‌شده را در بخش «مستندات مرمت» درون دانشنامه (کلید K) دنبال کنید.',
    ],
    homePos: { x: 9, y: 4, z: 5 },
    patrolRadius: 2.8,
    shirtColor: 0x1a7f7d,
    hatColor: 0xefe3ce,
    accentColor: 0xd49b4b,
    actionType: 'restore',
    actionLabelFa: 'دریافت بسته کمکی مرمت و مصالح',
  },
  {
    id: 'craftsman',
    nameFa: 'استاد بهرام معمار',
    roleFa: 'استادکار',
    greetingFa:
      'به کارگاه خوش آمدی! برای ساخت آبادی باید سنگ خام را با ابزار بتراشیم، خاک رس را با آب ورز دهیم و خشت و آجر بسازیم.',
    hintsFa: [
      'با کلیک چپ بلوک‌های طبیعی معدن و جنگل را استخراج کن و با کلیک راست سازه‌های خودت را بساز.',
      'ساختمان‌های آبادی را از منوی ساخت‌وساز (کلید B) ارتقا بده تا دستورهای کاشی فیروزه‌ای باز شوند.',
    ],
    homePos: { x: -7, y: 4, z: -4 },
    patrolRadius: 3.2,
    shirtColor: 0x9c4e32,
    hatColor: 0x453528,
    accentColor: 0xe3b15b,
    actionType: 'craft',
    actionLabelFa: 'گشودن کارگاه ساخت‌وساز و ترکیب مصالح',
  },
  {
    id: 'guide',
    nameFa: 'بانو سارا پارسا',
    roleFa: 'راهنمای گردشگری',
    greetingFa:
      'به آستانه پارسه خوش آمدید! اینجا بازآفرینی وکسل تخت جمشید بر پایه یافته‌های معتبر تاریخی است. به تابلوهای اطلاع‌رسانی توجه کنید.',
    hintsFa: [
      'دروازه ملل به دستور خشایارشا ساخته شد تا نمایندگان ملل گوناگون از آن وارد محوطه شوند.',
      'تالار آپادانا با ستون‌های بلند و سرستون‌های گاو و هما نماد شکوه مهندسی هخامنشی بوده است.',
    ],
    homePos: { x: 24, y: 4, z: -20 },
    patrolRadius: 2.5,
    shirtColor: 0x2c638c,
    hatColor: 0xf4ecd8,
    accentColor: 0xc99c4a,
    actionType: 'guide',
    actionLabelFa: 'شنیدن تاریخچه تخت جمشید',
  },
  {
    id: 'researcher',
    nameFa: 'دکتر کاوه رازی',
    roleFa: 'پژوهشگر',
    greetingFa:
      'پژوهش دقیق مرز میان واقعیت تاریخی و بازآفرینی هنری را روشن نگه می‌دارد. هر یافته جدید را در دانشنامه میراث ثبت می‌کنیم.',
    hintsFa: [
      'در دانشنامه میراث، اطلاعات تاریخی مستند به روشنی از بخش‌های بازسازی‌شده بازی تفکیک شده‌اند.',
      'مناطق جدید ایران مانند نقش جهان و ارگ بم با پیشرفت شما در کاوش و آبادی‌سازی گشوده می‌شوند.',
    ],
    homePos: { x: -3, y: 4, z: -8 },
    patrolRadius: 3.0,
    shirtColor: 0x5c4b75,
    hatColor: 0x2a2433,
    accentColor: 0x4eb5b0,
    actionType: 'encyclopedia',
    actionLabelFa: 'مطالعه دانشنامه میراث',
  },
  {
    id: 'merchant',
    nameFa: 'حاج رضا بازرگان',
    roleFa: 'بازرگان',
    greetingFa:
      'سلام و برکت بر شما! من سنگ، خشت، کاشی فیروزه‌ای، خوراک و ابزار کارگاهی را با سکه میراث معامله می‌کنم.',
    hintsFa: [
      'یافته‌های سفالی اضافی یا سنگ و چوب مازاد خود را می‌توانید بفروشید و کاشی فیروزه‌ای یا ابزار بخرید.',
      'ساخت بازارچه در آبادی دادوستد ما را پربرکت‌تر می‌کند.',
    ],
    homePos: { x: 4, y: 4, z: -7 },
    patrolRadius: 2.5,
    shirtColor: 0xb0752e,
    hatColor: 0xf0e4ca,
    accentColor: 0x158f8a,
    actionType: 'trade',
    actionLabelFa: 'دادوستد و بازارچه منابع',
  },
];

export const DISCOVERY_POINTS: DiscoveryPoint[] = [
  {
    id: 'disc_gate_inscription',
    regionId: 'persepolis',
    titleFa: 'سنگ‌نبشته دروازه ملل',
    pos: { x: 32, y: 9, z: -23 },
    rewardCoins: 35,
    rewardShards: 2,
    encyclopediaId: 'enc_gate_of_nations',
    verifiedFactFa:
      'سنگ‌نبشته سه‌زبانه خشایارشا (به پارسی باستان، ایلامی و بابلی) بر جرزهای دروازه ملل گواهی می‌دهد که ساخت این دروازه به فرمان او انجام شده است.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: جایگاه کاوش در این نقطه برای آشنایی تعاملی شما با کتیبه‌خوانی طراحی شده است.',
  },
  {
    id: 'disc_apadana_relief',
    regionId: 'persepolis',
    titleFa: 'قطعه نقش‌برجسته هدیه‌آوران',
    pos: { x: 42, y: 10, z: -31 },
    rewardCoins: 45,
    rewardShards: 2,
    encyclopediaId: 'enc_apadana',
    verifiedFactFa:
      'بر دیوارهای پلکان شرقی و شمالی کاخ آپادانا، صفوف نمایندگان بیست‌وسه سرزمین به همراه هدایا و پوشش‌های بومی حکاکی شده‌اند.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: چیدمان بلوکی این نقش‌برجسته‌ها نمایش ساده‌شده و قابل تعامل از آثار واقعی است.',
  },
  {
    id: 'disc_tablet_archive',
    regionId: 'persepolis',
    titleFa: 'الواح گلی باروی تخت جمشید',
    pos: { x: 52, y: 10, z: -42 },
    rewardCoins: 50,
    rewardShards: 3,
    encyclopediaId: 'enc_persepolis_tablets',
    verifiedFactFa:
      'الواح گلی تخت جمشید اسناد اداری و مالی به خط میخی ایلامی هستند که دستمزد کارگران، صنعتگران و زنان شاغل در ساخت پارسه را ثبت کرده‌اند.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: بازیابی این الواح در صحنه نمادین است و در موزه واقعی نگهداری و مطالعه می‌شوند.',
  },
  {
    id: 'disc_isfahan_tile',
    regionId: 'naqsh_e_jahan',
    titleFa: 'نمونه کاشی هفت‌رنگ صفوی',
    pos: { x: -38, y: 5, z: -38 },
    rewardCoins: 55,
    rewardShards: 2,
    encyclopediaId: 'enc_naqsh_e_jahan',
    verifiedFactFa:
      'میدان نقش جهان اصفهان در سده یازدهم هجری شکل گرفت و به دلیل کاشی‌کاری‌های فیروزه‌ای و لاجوردی هفت‌رنگ و معرق در بناهای پیرامونش شهرت جهانی دارد.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: غرفه فیروزه‌ای این بخش بازآفرینی فشرده‌ای از معماری میدان نقش جهان است.',
  },
  {
    id: 'disc_bam_adobe',
    regionId: 'bam',
    titleFa: 'نمونه خشت مسلح ارگ بم',
    pos: { x: 40, y: 5, z: 38 },
    rewardCoins: 55,
    rewardShards: 2,
    encyclopediaId: 'enc_bam_citadel',
    verifiedFactFa:
      'ارگ بم بزرگ‌ترین مجموعه خشتی جهان است که از خشت خام، چینه و الیاف گیاهی برای استحکام در برابر گرما و گذر زمان ساخته شده است.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: برج و باروی خشتی این بخش مقیاسی نمادین از ارگ تاریخی بم را نمایش می‌دهد.',
  },
  {
    id: 'disc_yazd_badgir',
    regionId: 'yazd',
    titleFa: 'الگوی بادگیر و قنات یزد',
    pos: { x: -40, y: 5, z: 38 },
    rewardCoins: 55,
    rewardShards: 2,
    encyclopediaId: 'enc_yazd_heritage',
    verifiedFactFa:
      'بادگیرهای یزد با بهره‌گیری از اختلاف فشار هوا و جریان باد، هوای خنک را به درون بنا هدایت می‌کنند و همراه با قنات‌ها زیست‌پذیری کویر را ممکن می‌سازند.',
    reconstructionNoteFa:
      'نکته بازسازی بازی: بادگیر وکسل حاضر برداشتی آموزشی از هندسه بادگیرهای چهارطرفه یزد است.',
  },
];

export const INFO_PLAQUES: InfoPlaqueDef[] = [
  {
    id: 'plaque_settlement',
    regionId: 'settlement',
    titleFa: 'تابلوی راهنمای پایگاه میراث‌بان',
    pos: { x: 0, y: 4, z: 2 },
    factFa:
      'در این آبادی می‌توانید منابع طبیعی اطراف را گردآوری کنید، با استادکاران و بازرگان گفت‌وگو کنید و هفت بنای تخصصی آبادی را احداث و ارتقا دهید.',
  },
  {
    id: 'plaque_staircase',
    regionId: 'persepolis',
    titleFa: 'اطلاع‌رسانی: پلکان بزرگ تخت جمشید',
    pos: { x: 25, y: 4, z: -26 },
    factFa:
      'پلکان ورودی تخت جمشید با پله‌هایی کم‌ارتفاع و عریض طراحی شده بود تا مهمانان با وقار و حتی سواره بر اسب از آن بالا بروند.',
    encyclopediaId: 'enc_persepolis_overview',
  },
  {
    id: 'plaque_apadana',
    regionId: 'persepolis',
    titleFa: 'نقطه اطلاع‌رسانی کاخ آپادانا',
    pos: { x: 37, y: 10, z: -34 },
    factFa:
      'کاخ آپادانا بزرگ‌ترین تالار بارعام تخت جمشید بوده است؛ ساخت آن در زمان داریوش بزرگ آغاز و در دوره خشایارشا به پایان رسید و دارای ۳۶ ستون در تالار مرکزی بوده است.',
    encyclopediaId: 'enc_apadana',
  },
];

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  {
    id: 'enc_persepolis_overview',
    titleFa: 'تخت جمشید (پارسه)',
    regionNameFa: 'فارس — مرودشت',
    periodFa: 'دوره هخامنشی (سده ۶ و ۵ پیش از میلاد)',
    verifiedSummaryFa:
      'تخت جمشید که در کتیبه‌ها با نام «پارسه» یاد شده، بر صفه‌ای سنگی در دامنه کوه رحمت ساخته شد. این مجموعه محل برگزاری آیین‌های نوروزی و پذیرش نمایندگان ساتراپی‌های شاهنشاهی هخامنشی بود.',
    gameplayNoteFa:
      'بخش تخت جمشید در این بازی یک بازآفرینی ساده‌شده وکسل از صفه، پلکان، دروازه ملل و کاخ آپادانا است و جایگزین مقیاس دقیق باستان‌شناسی نیست.',
  },
  {
    id: 'enc_gate_of_nations',
    titleFa: 'دروازه ملل (دروازه خشایارشا)',
    regionNameFa: 'تخت جمشید',
    periodFa: 'دوره خشایارشا هخامنشی',
    verifiedSummaryFa:
      'ورودی اصلی صفه تخت جمشید با تالاری چهارستونه و دو تندیس سنگی گاوهای بالدار با سر انسان در دو سوی ورودی شرقی و غربی که نماد نگهبانی و فرهمندی بودند.',
    gameplayNoteFa:
      'در جهان بازی، تندیس‌های محافظ به صورت مدل‌های سه‌بعدی ترکیبی در آستانه دروازه قرار گرفته‌اند.',
  },
  {
    id: 'enc_apadana',
    titleFa: 'کاخ آپادانا و سرستون‌های هخامنشی',
    regionNameFa: 'تخت جمشید',
    periodFa: 'داریوش بزرگ و خشایارشا',
    verifiedSummaryFa:
      'تالار مرکزی آپادانا حدود ۶۰ در ۶۰ متر مساحت داشته و سقف چوبی سدر آن بر ستون‌های بلند سنگی با سرستون‌های جفت‌گاو، شیر و هما استوار بوده است.',
    gameplayNoteFa:
      'در این صحنه چیدمان ستون‌ها برای پیاده‌روی راحت و اکتشاف در موتور وکسل فشرده‌سازی شده است.',
  },
  {
    id: 'enc_persepolis_tablets',
    titleFa: 'الواح گلی تخت جمشید',
    regionNameFa: 'تخت جمشید',
    periodFa: 'دوره داریوش بزرگ',
    verifiedSummaryFa:
      'هزاران لوح گلی به خط میخی ایلامی در باروی تخت جمشید کشف شده‌اند که گواه نظام اداری دقیق، پرداخت جیره برابر به کارگران زن و مرد و پرهیز از بیگاری در ساخت پارسه هستند.',
    gameplayNoteFa:
      'کشف لوح در بازی به عنوان نماد اهمیت اسناد مکتوب در شناخت تاریخ طراحی شده است.',
  },
  {
    id: 'enc_naqsh_e_jahan',
    titleFa: 'میدان نقش جهان اصفهان',
    regionNameFa: 'اصفهان',
    periodFa: 'دوره صفوی',
    verifiedSummaryFa:
      'میدانی مستطیل‌شکل به طول بیش از ۵۰۰ متر که چهار بنای شاخص (مسجد جامع عباسی، مسجد شیخ لطف‌الله، عمارت عالی‌قاپو و سردر قیصریه) پیرامون آن جای گرفته‌اند.',
    gameplayNoteFa:
      'پس از بازشدن این منطقه، غرفه نمادین نقش جهان با کاشی‌های فیروزه‌ای در شمال‌غرب نقشه قابل بازدید است.',
  },
  {
    id: 'enc_bam_citadel',
    titleFa: 'ارگ بم و معماری خشتی',
    regionNameFa: 'کرمان',
    periodFa: 'اشکانی تا قاجار',
    verifiedSummaryFa:
      'بزرگ‌ترین سازه خشتی جهان که پس از زمین‌لرزه ۱۳۸۲ با مشارکت مرمت‌گران ایرانی و یونسکو تحت حفاظت و مرمت علمی قرار گرفت.',
    gameplayNoteFa:
      'سازه خشتی جنوب‌شرق نقشه نمادی از لایه‌های تدافعی و خشت‌چینی ارگ بم است.',
  },
  {
    id: 'enc_yazd_heritage',
    titleFa: 'بافت تاریخی یزد و بادگیرها',
    regionNameFa: 'یزد',
    periodFa: 'میراث زنده کویر',
    verifiedSummaryFa:
      'بافت تاریخی یزد در فهرست میراث جهانی یونسکو ثبت شده و به واسطه ساباط‌ها، بادگیرها و قنات‌ها نمونه‌ای بی‌همتا از سازگاری با اقلیم خشک است.',
    gameplayNoteFa:
      'در بخش جنوب‌غربی نقشه، نمونه بادگیر و معماری خشتی یزد در دسترس کاوشگران قرار می‌گیرد.',
  },
  {
    id: 'enc_kahgel_conservation',
    titleFa: 'کاهگل و نگهداری دوره‌ای معماری خشتی',
    regionNameFa: 'یزد، ارگ بم و فلات ایران',
    periodFa: 'معماری بومی خشت و گل',
    verifiedSummaryFa:
      'کاهگل آمیزه‌ای سنتی از خاک رس، آب و کاه خردشده است که پیش از فصل بارش بر بام‌ها و دیوارهای خشتی کشیده می‌شود تا آب را دفع کرده و از فرسایش بادی و نشست جلوگیری کند.',
    gameplayNoteFa:
      'در چرخه اقلیمی بازی، پیش از آغاز فاز بارش و باد بر سازه‌های خشتی بی‌اندود هشدار نمایش داده می‌شود؛ کاهگل‌کاری پیشگیرانه از فرسودگی جلوگیری می‌کند.',
  },
  {
    id: 'enc_persepolis_drainage',
    titleFa: 'شبکه آبروهای سنگی و زهکشی صفه تخت جمشید',
    regionNameFa: 'تخت جمشید (پارسه)',
    periodFa: 'دوره هخامنشی',
    verifiedSummaryFa:
      'مهندسان هخامنشی درون سنگ بستر و زیر کف کاخ‌های صفه تخت جمشید مجراهای آبروی سنگی شیب‌دار تعبیه کرده بودند تا آب باران و برف کوه رحمت بدون نفوذ به دیوارهای خشتی از لبه صفه تخلیه شود.',
    gameplayNoteFa:
      'بازسازی بازی: آبروی روباز پنج‌بخشی در لبه جنوبی صفه، منطق واقعی لایروبی رسوب، آب‌بندی سنگی (نه خشت یا چوب) و گشودن دریچه خروجی را شبیه‌سازی می‌کند.',
  },
  {
    id: 'enc_chogha_zanbil',
    titleFa: 'زیگورات چغازنبیل: تفکیک خشت مسلح و آجر لعاب‌دار',
    regionNameFa: 'خوزستان — شوش',
    periodFa: 'دوره ایلام میانه (حدود ۱۲۵۰ پیش از میلاد)',
    verifiedSummaryFa:
      'زیگورات چغازنبیل با هسته‌ای از خشت خام مسلح به الیاف گیاهی و پوسته‌ای ضخیم از آجر پخته کتیبه‌دار، آجرهای لعاب‌دار و ناودان‌های عایق‌بندی‌شده با قیر طبیعی ساخته شده است.',
    gameplayNoteFa:
      'وضعیت ثبت‌سایت: این محوطه در ثبت‌سایت چندفازی به عنوان «آماده توسعه سه‌بعدی (فاز ۲)» با نقشه مصالح و چالش لایه‌بندی ایلامی ساختاردهی شده است.',
  },
  {
    id: 'enc_hegmataneh',
    titleFa: 'تپه هگمتانه و شهرسازی منظم باستانی',
    regionNameFa: 'همدان',
    periodFa: 'دوره ماد و هخامنشی',
    verifiedSummaryFa:
      'تپه هگمتانه دربردارنده بافتی منظم با معابر متقاطع، واحدهای مسکونی خشتی، آبراه‌های سنگی و پایه‌ستون‌های سنگی در لایه‌های هم‌پیوند تاریخی است.',
    gameplayNoteFa:
      'وضعیت ثبت‌سایت: پروفایل چینه‌شناسی و نقشه معابر هگمتانه در رجیستری سایت‌ها برای توسعه بخش سه‌بعدی آتی بدون اختلال در فریم‌ریت کنونی آماده شده است.',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_welcome',
    titleFa: 'به سرزمین میراث خوش آمدید',
    descriptionFa:
      'نخستین مأموریت میراث‌بان برای آشنایی با آبادی مرکزی، دیدار با کارشناسان، کاوش در تخت جمشید و آغاز ساخت‌وساز.',
    isMain: true,
    steps: [
      { id: 'step_explore_settlement', textFa: '۱. گشت‌وگذار در آبادی اولیه' },
      { id: 'step_meet_archaeologist', textFa: '۲. دیدار با باستان‌شناس (دکتر فرهمند)' },
      { id: 'step_travel_persepolis', textFa: '۳. سفر به محوطه تخت جمشید' },
      { id: 'step_discover_gate', textFa: '۴. کشف دروازه ملل' },
      { id: 'step_inspect_relief', textFa: '۵. بررسی یک نقش‌برجسته یا سنگ‌نبشته تاریخی' },
      { id: 'step_visit_apadana_info', textFa: '۶. بازدید از نقطه اطلاع‌رسانی نزدیک کاخ آپادانا' },
      { id: 'step_collect_resource', textFa: '۷. گردآوری یک منبع ساختمانی پایه (کلیک چپ روی سنگ/چوب/خاک رس)' },
      { id: 'step_build_settlement', textFa: '۸. ساخت یا چیدن یک سازه کوچک در آبادی' },
    ],
    rewardCoins: 100,
    rewardHeritage: 35,
    rewardItems: [
      { itemId: 'turquoise_tile', qty: 4 },
      { itemId: 'restoration_kit', qty: 2 },
    ],
  },
  {
    id: 'mission_restoration',
    titleFa: 'مستندنگاری و حفاظت علمی از آثار',
    descriptionFa:
      'با راهنمایی استاد شیرین کاشانی، ابتدا آسیب‌های محوطه‌های تاریخی را پایش و مستندنگاری کنید و سپس با مصالح اصیل مرمت نمایید.',
    isMain: false,
    steps: [
      { id: 'step_talk_restorer', textFa: 'گفت‌وگو با مرمت‌گر (استاد کاشانی)' },
      { id: 'step_document_damage', textFa: 'پایش و مستندنگاری یک بخش آسیب‌دیده با حالت مستندنگاری (کلید C)' },
      { id: 'step_restore_two', textFa: 'مرمت اصولی ۲ بخش مستندسازی‌شده با مصالح سازگار و پایش در دفترچه' },
    ],
    rewardCoins: 95,
    rewardHeritage: 35,
    rewardItems: [{ itemId: 'persian_pattern', qty: 3 }],
  },
  {
    id: 'mission_village_growth',
    titleFa: 'توسعه آبادی میراث‌بان',
    descriptionFa:
      'دو بنای تخصصی در آبادی مرکزی احداث یا ارتقا دهید و تیم کارشناسان خود را سازمان‌دهی کنید.',
    isMain: false,
    steps: [
      { id: 'step_build_workshop', textFa: 'احداث کارگاه ساخت‌وساز در آبادی (منوی ساخت‌وساز [B])' },
      { id: 'step_build_second', textFa: 'احداث یا ارتقای دومین بنای آبادی' },
    ],
    rewardCoins: 90,
    rewardHeritage: 25,
    rewardItems: [{ itemId: 'building_kit', qty: 2 }],
  },
  {
    id: 'mission_trade_craft',
    titleFa: 'چرخه استادکاری و بازارچه',
    descriptionFa:
      'در کارگاه مصالح تازه بسازید و با حاج رضا بازرگان دادوستد انجام دهید.',
    isMain: false,
    steps: [
      { id: 'step_craft_item', textFa: 'ساخت یک مورد در بخش ترکیب و ساخت‌وساز' },
      { id: 'step_trade_merchant', textFa: 'انجام یک معامله با بازرگان آبادی' },
    ],
    rewardCoins: 60,
    rewardHeritage: 20,
    rewardItems: [{ itemId: 'marble', qty: 4 }],
  },
  {
    id: 'mission_kahgel',
    titleFa: 'کاهگل‌کاری و حفاظت پیشگیرانه',
    descriptionFa:
      'پیش از فرارسیدن بارش و باد فصلی، سازه‌های خشتی آبادی و محوطه‌ها را با اندود کاهگل عایق‌بندی کنید.',
    isMain: false,
    steps: [
      { id: 'step_craft_kahgel', textFa: 'تهیه اندود کاهگل حفاظتی در بخش ترکیب مصالح (کلید I)' },
      { id: 'step_apply_kahgel', textFa: 'کاهگل‌کاری ۳ بخش خشتی آسیب‌پذیر با کلید E یا راست‌کلیک' },
    ],
    rewardCoins: 75,
    rewardHeritage: 30,
    rewardItems: [
      { itemId: 'kahgel', qty: 4 },
      { itemId: 'restoration_kit', qty: 1 },
    ],
  },
];

export const HERITAGE_DAMAGE_CATALOG: Record<string, DamagedBlockMeta> = {
  '40,10,-32': {
    key: '40,10,-32',
    coords: { x: 40, y: 10, z: -32 },
    regionId: 'persepolis',
    blockId: 'damaged_relief',
    restoreTargetBlock: 'persian_pattern',
    titleFa: 'حاشیه نقش‌برجسته جنوبی کاخ آپادانا',
    eraFa: 'دوره هخامنشی',
    damageTypeFa: 'ترک مویین و سایش نقش‌برجسته نیلوفر بر اثر تغییرات دمایی',
    recommendedMaterials: ['persian_pattern', 'restoration_kit'],
    verifiedFactFa:
      'نقش‌برجسته‌های گل نیلوفر دوازده‌پر در لبه پلکان و ازاره کاخ آپادانا از سنگ آهک خاکستری مرودشت تراشیده شده‌اند و از حساس‌ترین اجزای تزئینی پارسه هستند.',
    reconstructionNoteFa:
      'بازسازی تعاملی: ثبت وضعیت آسیب پیش از جای‌گذاری قطعه هم‌جنس، از مرمت شتاب‌زده و تغییر بافت تاریخی جلوگیری می‌کند.',
  },
  '50,10,-32': {
    key: '50,10,-32',
    coords: { x: 50, y: 10, z: -32 },
    regionId: 'persepolis',
    blockId: 'damaged_relief',
    restoreTargetBlock: 'persian_pattern',
    titleFa: 'ازاره نقش‌برجسته شرقی کاخ آپادانا',
    eraFa: 'دوره هخامنشی',
    damageTypeFa: 'فرسایش سطحی و لب‌پریدگی لبه‌های حکاکی سنگی',
    recommendedMaterials: ['persian_pattern', 'restoration_kit'],
    verifiedFactFa:
      'در حفاظت سنگی تخت جمشید، پس از عکاسی فتوگرامتری و ثبت ترک‌ها، استحکام‌بخشی حداقلی و سازگار با سنگ آهک بومی انجام می‌شود.',
    reconstructionNoteFa:
      'بازسازی تعاملی: در محیط وکسل بازی، پس از مستندنگاری می‌توانید با «نقش‌برجسته ایرانی» یا «بسته مرمت میراث» این بخش را تثبیت کنید.',
  },
  '38,10,-44': {
    key: '38,10,-44',
    coords: { x: 38, y: 10, z: -44 },
    regionId: 'persepolis',
    blockId: 'damaged_stone',
    restoreTargetBlock: 'achaemenid_stone',
    titleFa: 'جرز سنگی جبهه غربی کاخ آپادانا',
    eraFa: 'دوره هخامنشی',
    damageTypeFa: 'پوسته‌شدن و نم‌زدگی در درزهای سنگ آهک',
    recommendedMaterials: ['achaemenid_stone', 'restoration_kit'],
    verifiedFactFa:
      'بلوک‌های عظیم سنگ آهک پارسه بدون ملات و با بست‌های فلزی دم‌چلچله‌ای جفت می‌شدند؛ نفوذ رطوبت باعث لایه‌لایه شدن سطح سنگ می‌شود.',
    reconstructionNoteFa:
      'بازسازی تعاملی: استفاده از مصالح نامتجانس مثل خشت یا چوب روی جرز سنگی هخامنشی در سامانه بازی خطای اصالت می‌دهد.',
  },
  '33,9,-22': {
    key: '33,9,-22',
    coords: { x: 33, y: 9, z: -22 },
    regionId: 'persepolis',
    blockId: 'damaged_stone',
    restoreTargetBlock: 'achaemenid_stone',
    titleFa: 'پایه سنگی جنوبی دروازه ملل',
    eraFa: 'دوره خشایارشا هخامنشی',
    damageTypeFa: 'فرسایش بادی و سایش لبه‌های تکیه‌گاه سنگی',
    recommendedMaterials: ['achaemenid_stone', 'restoration_kit'],
    verifiedFactFa:
      'آستانه دروازه ملل در معرض بادهای فصلی دشت مرودشت قرار دارد و پایش دوره‌ای سایش سطحی آن بخش مهمی از نگهداری پارسه است.',
    reconstructionNoteFa:
      'بازسازی تعاملی: این قطعه پس از ثبت آسیب تنها با «سنگ هخامنشی» یا «بسته مرمت میراث» قابل مرمت و پایش است.',
  },
  '-34,6,-34': {
    key: '-34,6,-34',
    coords: { x: -34, y: 6, z: -34 },
    regionId: 'naqsh_e_jahan',
    blockId: 'damaged_relief',
    restoreTargetBlock: 'turquoise_tile',
    titleFa: 'ستون کاشی‌کاری غرفه میدان نقش جهان',
    eraFa: 'دوره صفوی',
    damageTypeFa: 'تورق لعاب و جداشدگی کاشی فیروزه‌ای از ملات گچ',
    recommendedMaterials: ['turquoise_tile', 'restoration_kit'],
    verifiedFactFa:
      'کاشی‌های لعاب‌دار صفوی در اصفهان بر بستر ملات گچ و آهک نصب می‌شدند؛ رطوبت و یخبندان موجب جداشدن لعاب از بدنه سفالی می‌شود.',
    reconstructionNoteFa:
      'بازسازی تعاملی: برای حفظ اصالت دوره صفوی، این بخش تنها با «کاشی فیروزه‌ای» یا «بسته مرمت میراث» مرمت می‌شود.',
  },
  '37,5,32': {
    key: '37,5,32',
    coords: { x: 37, y: 5, z: 32 },
    regionId: 'bam',
    blockId: 'damaged_stone',
    restoreTargetBlock: 'mud_brick',
    titleFa: 'دیواره خشتی حصار ارگ بم',
    eraFa: 'معماری خشتی تاریخی',
    damageTypeFa: 'شسته‌شدن ملات کاهگل و ترک نشست در دیوار خشتی',
    recommendedMaterials: ['mud_brick', 'restoration_kit'],
    verifiedFactFa:
      'در مرمت سازه‌های خشتی ارگ بم، افزودن مصالح سخت غیرهم‌جنس مانند سنگ آهک یا سیمان به جای خشت و کاهگل سبب تنش و تخریب بیشتر دیوار می‌شود.',
    reconstructionNoteFa:
      'بازسازی تعاملی: این بخش بومی تنها با «خشت و گل» یا «بسته مرمت میراث» سازگار است و پس از مرمت در دفترچه ثبت می‌شود.',
  },
};

export function getDamagedBlockMeta(
  x: number,
  y: number,
  z: number,
  blockId: BlockId,
): DamagedBlockMeta {
  const key = `${x},${y},${z}`;
  const exact = HERITAGE_DAMAGE_CATALOG[key];
  if (exact) return exact;

  const isRelief = blockId === 'damaged_relief';
  const regionId: RegionId =
    x >= 22 && z <= -15
      ? 'persepolis'
      : x <= -24 && z <= -24
        ? 'naqsh_e_jahan'
        : x >= 24 && z >= 24
          ? 'bam'
          : x <= -24 && z >= 24
            ? 'yazd'
            : 'persepolis';

  return {
    key,
    coords: { x, y, z },
    regionId,
    blockId: isRelief ? 'damaged_relief' : 'damaged_stone',
    restoreTargetBlock: isRelief ? 'persian_pattern' : 'achaemenid_stone',
    titleFa: isRelief ? 'قطعه نقش‌برجسته آسیب‌دیده' : 'قطعه سنگی آسیب‌دیده',
    eraFa: 'دوره تاریخی حفاظت‌شده',
    damageTypeFa: isRelief ? 'سایش و ترک سطح نقش‌برجسته' : 'فرسایش سطحی و ترک سنگ',
    recommendedMaterials: isRelief
      ? ['persian_pattern', 'restoration_kit']
      : ['achaemenid_stone', 'restoration_kit'],
    verifiedFactFa:
      'ثبت وضعیت کنونی اثر پیش از هرگونه مداخله، از اصول پایه حفاظت علمی میراث فرهنگی است.',
    reconstructionNoteFa:
      'بازسازی تعاملی: پس از مستندنگاری، با مصالح سازگار مرمت و وضعیت نهایی را پایش کنید.',
  };
}

export function getDayPhase(timeOfDay: number): DayPhase {
  const norm = ((timeOfDay % 1) + 1) % 1;
  if (norm >= 0.25 && norm < 0.73) return 'day';
  if (norm >= 0.73 && norm < 0.82) return 'dusk';
  return 'night';
}

export const BUILDING_PREFERRED_NPC: Record<SettlementBuildingId, NPCId> = {
  workshop: 'craftsman',
  storage: 'craftsman',
  archaeology_center: 'archaeologist',
  restoration_workshop: 'restorer',
  research_center: 'researcher',
  marketplace: 'merchant',
  residential: 'guide',
};

export function computeSettlementProductivity(
  buildings: Record<SettlementBuildingId, SettlementBuildingState>,
): SettlementProductivity {
  const w = buildings.workshop;
  const st = buildings.storage;
  const ar = buildings.archaeology_center;
  const rw = buildings.restoration_workshop;
  const rc = buildings.research_center;
  const mk = buildings.marketplace;
  const res = buildings.residential;

  const hasStaff = (b?: SettlementBuildingState) => Boolean(b && b.level > 0 && b.assignedNpcId);
  const hasSynergy = (id: SettlementBuildingId, b?: SettlementBuildingState) =>
    Boolean(b && b.level > 0 && b.assignedNpcId === BUILDING_PREFERRED_NPC[id]);

  const wLvl = w?.level ?? 0;
  const stLvl = st?.level ?? 0;
  const arLvl = ar?.level ?? 0;
  const rwLvl = rw?.level ?? 0;
  const rcLvl = rc?.level ?? 0;
  const mkLvl = mk?.level ?? 0;
  const resLvl = res?.level ?? 0;

  const assignedList = Object.values(buildings).filter((b) => b.level > 0 && b.assignedNpcId);
  const synergyCount = assignedList.filter(
    (b) => b.assignedNpcId === BUILDING_PREFERRED_NPC[b.id],
  ).length;

  return {
    craftCoinBonus: hasStaff(w) ? (hasSynergy('workshop', w) ? 8 : 4) + wLvl * 2 : 0,
    craftHeritageBonus: hasStaff(w) ? (hasSynergy('workshop', w) ? 3 : 1) : 0,
    gatherBonusInterval:
      stLvl > 0 ? (hasStaff(st) ? (hasSynergy('storage', st) ? 2 : 3) : 5) : 0,
    archaeologyBonusCoins:
      arLvl * 10 + (hasStaff(ar) ? (hasSynergy('archaeology_center', ar) ? 15 : 8) : 0),
    archaeologyBonusHeritage:
      arLvl * 5 + (hasStaff(ar) ? (hasSynergy('archaeology_center', ar) ? 6 : 3) : 0),
    restorationBonusCoins:
      rwLvl * 5 + (hasStaff(rw) ? (hasSynergy('restoration_workshop', rw) ? 12 : 6) : 0),
    restorationBonusHeritage: hasStaff(rw)
      ? hasSynergy('restoration_workshop', rw)
        ? 6
        : 3
      : 0,
    researchHeritageBonus:
      rcLvl * 2 + (hasStaff(rc) ? (hasSynergy('research_center', rc) ? 5 : 2) : 0),
    marketDiscount: Math.min(
      0.45,
      mkLvl * 0.1 + (hasStaff(mk) ? (hasSynergy('marketplace', mk) ? 0.08 : 0.04) : 0),
    ),
    marketSellBonus: hasStaff(mk) ? (hasSynergy('marketplace', mk) ? 3 : 1) : 0,
    specialistSlots: 1 + resLvl,
    assignedCount: assignedList.length,
    synergyCount,
  };
}

export function getBuildingProductivitySummaryFa(
  id: SettlementBuildingId,
  state: SettlementBuildingState,
): { textFa: string; isSynergy: boolean } {
  if (state.level <= 0) {
    return { textFa: 'برای فعال‌سازی بهره‌وری ابتدا این بنا را احداث کنید.', isSynergy: false };
  }
  const hasStaff = Boolean(state.assignedNpcId);
  const isSynergy = state.assignedNpcId === BUILDING_PREFERRED_NPC[id];

  switch (id) {
    case 'workshop':
      return {
        textFa: hasStaff
          ? isSynergy
            ? `هم‌افزایی استادکاری: +${8 + state.level * 2} سکه و +۳ امتیاز میراث به ازای هر ساخت`
            : `کارشناس مستقر: +${4 + state.level * 2} سکه و +۱ امتیاز میراث به ازای هر ساخت`
          : 'ساخت‌وساز پیشرفته باز است (با استقرار کارشناس پاداش تولید فعال می‌شود).',
        isSynergy,
      };
    case 'storage':
      return {
        textFa: hasStaff
          ? isSynergy
            ? 'بهره‌وری کامل: هر ۲ استخراج، +۱ منبع اضافی ذخیره می‌شود'
            : 'کارشناس مستقر: هر ۳ استخراج، +۱ منبع اضافی ذخیره می‌شود'
          : 'پشتیبانی انبار: هر ۵ استخراج، +۱ منبع اضافی (با کارشناس سریع‌تر می‌شود).',
        isSynergy,
      };
    case 'archaeology_center':
      return {
        textFa: hasStaff
          ? isSynergy
            ? `هم‌افزایی کاوش: +${state.level * 10 + 15} سکه و +${state.level * 5 + 6} میراث در هر کشف`
            : `پشتیبانی کاوش: +${state.level * 10 + 8} سکه و +${state.level * 5 + 3} میراث در هر کشف`
          : `پاداش پایه بنا: +${state.level * 10} سکه و +${state.level * 5} میراث در هر کشف`,
        isSynergy,
      };
    case 'restoration_workshop':
      return {
        textFa: hasStaff
          ? isSynergy
            ? `هم‌افزایی مرمت: +${state.level * 5 + 12} سکه و +۶ میراث اضافه در هر مرمت`
            : `پشتیبانی مرمت: +${state.level * 5 + 6} سکه و +۳ میراث اضافه در هر مرمت`
          : `پاداش پایه مرمت: +${state.level * 5} سکه اضافه در هر مرمت`,
        isSynergy,
      };
    case 'research_center':
      return {
        textFa: hasStaff
          ? isSynergy
            ? `هم‌افزایی پژوهش: +${state.level * 2 + 5} امتیاز میراث هنگام مستندنگاری و مطالعه`
            : `کارشناس مستقر: +${state.level * 2 + 2} امتیاز میراث هنگام مستندنگاری`
          : `پاداش پژوهش: +${state.level * 2} امتیاز میراث هنگام مستندنگاری`,
        isSynergy,
      };
    case 'marketplace': {
      const pct = Math.round(
        (state.level * 0.1 + (hasStaff ? (isSynergy ? 0.08 : 0.04) : 0)) * 100,
      );
      return {
        textFa: hasStaff
          ? isSynergy
            ? `هم‌افزایی بازرگانی: ${pct}٪ تخفیف خرید و +۳ سکه اضافه در هر فروش`
            : `تخفیف فعال: ${pct}٪ تخفیف خرید و +۱ سکه اضافه در هر فروش`
          : `تخفیف پایه بازارچه: ${pct}٪ تخفیف خرید منابع`,
        isSynergy,
      };
    }
    case 'residential':
      return {
        textFa: `ظرفیت اسکان کارشناسان: ${1 + state.level} جایگاه فعال در آبادی${
          hasStaff ? ' (پایش شبانه‌روزی سرای کارشناسان فعال است)' : ''
        }`,
        isSynergy,
      };
  }
}

export function getNpcContextualLineFa(
  npcId: NPCId,
  dayPhase: DayPhase,
  assignedBuildingId?: SettlementBuildingId,
): string {
  const assignedBuilding = assignedBuildingId
    ? SETTLEMENT_BUILDINGS.find((b) => b.id === assignedBuildingId)
    : undefined;

  if (dayPhase === 'night') {
    return assignedBuilding
      ? `در این ساعت شب برای استراحت به سرای کارشناسان بازگشته‌ام؛ فردا صبح دوباره به «${assignedBuilding.nameFa}» سر می‌زنم.`
      : 'در حال استراحت شبانه در سرای کارشناسان آبادی هستم، اما اگر پرسشی درباره مأموریت‌ها دارید با کمال میل پاسخ می‌دهم.';
  }
  if (dayPhase === 'dusk') {
    return assignedBuilding
      ? `با نزدیک شدن غروب، گزارش امروز «${assignedBuilding.nameFa}» را جمع‌بندی می‌کنم و به سمت سرای کارشناسان می‌روم.`
      : 'آفتاب رو به غروب است؛ پس از جمع‌بندی یادداشت‌های امروز به استراحتگاه آبادی بازمی‌گردم.';
  }

  if (assignedBuilding) {
    return `هم‌اکنون در «${assignedBuilding.nameFa}» مستقر هستم و طبق برنامه روزانه بهره‌وری این بخش را پشتیبانی می‌کنم.`;
  }

  switch (npcId) {
    case 'archaeologist':
      return 'در حال بررسی نقشه‌های کاوش روزانه در پایگاه باستان‌شناسی آبادی هستم.';
    case 'restorer':
      return 'امروز روند مستندنگاری و سلامت بخش‌های سنگی و خشتی را پایش می‌کنم.';
    case 'craftsman':
      return 'در محدوده کارگاه آماده تراش سنگ، پخت آجر و ترکیب مصالح بومی هستم.';
    case 'guide':
      return 'در آستانه مسیر تخت جمشید آماده راهنمایی بازدیدکنندگان و میراث‌بانان هستم.';
    case 'researcher':
      return 'در حال تطبیق یافته‌های میدانی امروز با اسناد تاریخی دانشنامه هستم.';
    case 'merchant':
      return 'بارهای مصالح و ابزارهای روزانه آماده دادوستد در بازارچه آبادی است.';
  }
}

export const KAHGEL_CULTURAL_BRIDGE_FA =
  'کاهگل ترکیبی از گل رس و کاه است که پیش از بارش، بام‌ها و دیوارهای خشتی را در برابر شسته‌شدن و باد محافظت می‌کند.';

export function getClimatePhaseMetaFa(phase: ClimatePhase): {
  labelFa: string;
  hintFa: string;
} {
  switch (phase) {
    case 'calm':
      return {
        labelFa: 'اقلیم آرام',
        hintFa: 'هوای صاف برای ساخت‌وساز و آماده‌سازی کاهگل',
      };
    case 'pre_weather':
      return {
        labelFa: 'هشدار پیش از بارش',
        hintFa: 'بام‌ها و دیوارهای خشتی بی‌اندود را پیش از توفان کاهگل‌کاری کنید',
      };
    case 'erosion_storm':
      return {
        labelFa: 'بارش و باد فرساینده',
        hintFa: 'خشت‌های بی‌اندود در معرض فرسایش‌اند؛ اندود کاهگل از سازه محافظت می‌کند',
      };
  }
}

export function getEarthenStatusLabelFa(status: EarthenCoatStatus): string {
  switch (status) {
    case 'protected_coat':
      return 'کاهگل‌کاری‌شده و ایمن';
    case 'needs_coat':
      return 'خشت بی‌اندود — نیازمند کاهگل';
    case 'eroded':
      return 'خشت فرسوده‌شده — نیازمند مرمت';
  }
}

export const INITIAL_AUTHENTICITY_INDEX = 82;

export const HERITAGE_ZONE_PROFILES: Partial<Record<RegionId, HeritageZoneProfile>> = {
  persepolis: {
    regionId: 'persepolis',
    nameFa: 'حریم تخت جمشید',
    eraFa: 'دوره هخامنشی',
    authenticMaterials: [
      'achaemenid_stone',
      'persian_pattern',
      'marble',
      'sandstone',
      'restoration_kit',
    ],
    fitReasonFa:
      'سازه‌های تخت جمشید با سنگ آهک تراش‌خورده هخامنشی، مرمر و نقش‌برجسته سنگی بدون ملات بنا شده‌اند.',
    mismatchTipFa:
      'افزودن خشت، چوب یا کاشی معاصر در بنای سنگی هخامنشی اصالت دوره را مخدوش می‌کند.',
  },
  naqsh_e_jahan: {
    regionId: 'naqsh_e_jahan',
    nameFa: 'میدان نقش جهان',
    eraFa: 'دوره صفوی',
    authenticMaterials: [
      'turquoise_tile',
      'traditional_brick',
      'persian_pattern',
      'marble',
      'restoration_kit',
    ],
    fitReasonFa:
      'تزئینات معماری صفوی اصفهان بر کاشی فیروزه‌ای لعاب‌دار، آجر سنتی و نقوش هندسی ایرانی استوار است.',
    mismatchTipFa:
      'جایگزینی کاشی لعاب‌دار صفوی با خشت خام یا سنگ ناهمگون با بافت معماری اصفهان سازگار نیست.',
  },
  bam: {
    regionId: 'bam',
    nameFa: 'حصار ارگ بم',
    eraFa: 'معماری خشتی تاریخی',
    authenticMaterials: [
      'mud_brick',
      'traditional_brick',
      'clay',
      'sandstone',
      'restoration_kit',
    ],
    fitReasonFa:
      'ارگ بم بزرگ‌ترین سازه خشتی جهان است و مرمت آن نیازمند خشت و گل هم‌جنس و تنفس‌پذیر است.',
    mismatchTipFa:
      'استفاده از سنگ سخت یا کاشی روی دیوار خشتی ارگ بم تنش رطوبتی و گسست ساختاری ایجاد می‌کند.',
  },
  yazd: {
    regionId: 'yazd',
    nameFa: 'بافت تاریخی یزد',
    eraFa: 'معماری کویری خشت و آجر',
    authenticMaterials: [
      'mud_brick',
      'traditional_brick',
      'clay',
      'wood',
      'sandstone',
      'restoration_kit',
    ],
    fitReasonFa:
      'بافت تاریخی یزد با خشت و گل، آجر سنتی و چوب بومی سازگار با اقلیم گرم و خشک شکل گرفته است.',
    mismatchTipFa:
      'مصالح غیربومی و سنگین در بافت خشتی یزد با هویت معماری کویری ناهمخوان است.',
  },
};

export function getHeritageZoneProfile(regionId: RegionId): HeritageZoneProfile | null {
  return HERITAGE_ZONE_PROFILES[regionId] ?? null;
}

export function getHeritageZoneProfileAt(x: number, z: number): HeritageZoneProfile | null {
  for (const r of REGIONS) {
    if (r.id === 'settlement' || !r.has3DSector) continue;
    if (
      x >= r.bounds.minX &&
      x <= r.bounds.maxX &&
      z >= r.bounds.minZ &&
      z <= r.bounds.maxZ
    ) {
      return HERITAGE_ZONE_PROFILES[r.id] ?? null;
    }
  }
  return null;
}

export function getAuthenticityGradeFa(index: number): {
  labelFa: string;
  tone: 'high' | 'medium' | 'low';
} {
  if (index >= 85) return { labelFa: 'اصالت ممتاز', tone: 'high' };
  if (index >= 65) return { labelFa: 'نیازمند مراقبت', tone: 'medium' };
  return { labelFa: 'آسیب‌دیده از مداخله ناهمخوان', tone: 'low' };
}

export function getAuthenticityFitReasonFa(
  regionId: RegionId,
  eraFa: string,
  itemId: ItemId,
  itemNameFa: string,
): string {
  const profile = HERITAGE_ZONE_PROFILES[regionId];
  if (itemId === 'restoration_kit') {
    return `«${itemNameFa}» شامل ملات و مصالح برگشت‌پذیرِ استانداردِ سازگار با «${eraFa}» است.`;
  }
  if (profile) {
    return `«${itemNameFa}» با مصالح اصیل «${eraFa}» هم‌جنس است؛ ${profile.fitReasonFa}`;
  }
  return `«${itemNameFa}» از نظر جنس و دوره تاریخی با بافت «${eraFa}» همخوانی کامل دارد.`;
}


