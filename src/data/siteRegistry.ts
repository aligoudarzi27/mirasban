import { RegionDef, RegionId, SiteReadinessPhase, SiteRegistryEntry } from '../types/game';

export const SITE_REGISTRY: SiteRegistryEntry[] = [
  {
    id: 'settlement',
    nameFa: 'آبادی مرکزی میراث‌بان',
    provinceFa: 'دشت مرودشت — پایگاه مرکزی',
    eraFa: 'پایگاه معاصر حفاظت و بازسازی',
    readiness: 'playable_3d',
    phaseOrder: 1,
    summaryFa:
      'محوطه پایگاه مرکزی شما و گروه کارشناسان میراث؛ محلی برای ساخت کارگاه‌ها، انبار منابع و آماده‌سازی مأموریت‌ها.',
    unlockHintFa: 'از آغاز ماجراجویی در دسترس است.',
    verifiedHistoryFa:
      'پایگاه‌های میدانی مرمت در کنار محوطه‌های تاریخی واقعی برای استقرار تیم‌های باستان‌شناسی، مستندنگاری و کارگاه مصالح بومی ایجاد می‌شوند.',
    gameReconstructionNoteFa:
      'بازسازی بازی: این آبادی یک هاب سندباکس تعاملی برای پیوند دادن استخراج، تولید مصالح و پژوهش میدانی است.',
    architecturalProfileFa: 'بناهای خشتی، آجری و سنگی معاصر هماهنگ با اقلیم دشت مرودشت',
    encyclopediaEntryIds: ['enc_kahgel_conservation'],
    spawnPos: { x: 0, y: 5, z: 6 },
    bounds: { minX: -22, maxX: 22, minZ: -22, maxZ: 22 },
    defaultUnlocked: true,
    has3DSector: true,
  },
  {
    id: 'persepolis',
    nameFa: 'تخت جمشید (پارسه)',
    provinceFa: 'استان فارس — مرودشت',
    eraFa: 'دوره هخامنشی (حدود ۵۱۸ پیش از میلاد)',
    readiness: 'playable_3d',
    phaseOrder: 1,
    summaryFa:
      'مجموعه باشکوه پایتخت آیینی هخامنشیان در دامنه کوه رحمت شامل پلکان ورودی، دروازه ملل، کاخ آپادانا، شبکه آبروها و نقش‌برجسته‌های تاریخی.',
    unlockHintFa: 'از آغاز ماجراجویی در شمال‌شرق آبادی قابل دسترسی است.',
    verifiedHistoryFa:
      'صفه سنگی پارسه بر دامنه کوه رحمت دارای شبکه مهندسی آبروهای سنگی زیرزمینی و سطحی برای هدایت رواناب باران بدون آسیب به پی‌های خشتی و سنگی بوده است.',
    gameReconstructionNoteFa:
      'بازسازی بازی: مقیاس کاخ آپادانا و آبروی سنگی پنج‌بخشی صفه برای تجربه مستقیم و کشف علت‌ومعلول مهندسی در وکسل فشرده‌سازی شده است.',
    architecturalProfileFa: 'سنگ آهک تراش‌خورده مرودشت با بست‌های فلزی و آبروهای سنگی بدون ملات',
    encyclopediaEntryIds: [
      'enc_persepolis_overview',
      'enc_gate_of_nations',
      'enc_apadana',
      'enc_persepolis_tablets',
      'enc_persepolis_drainage',
    ],
    engineeringChallengeId: 'persepolis_drainage',
    spawnPos: { x: 25, y: 5, z: -20 },
    bounds: { minX: 22, maxX: 62, minZ: -60, maxZ: -15 },
    defaultUnlocked: true,
    has3DSector: true,
  },
  {
    id: 'naqsh_e_jahan',
    nameFa: 'میدان نقش جهان',
    provinceFa: 'استان اصفهان',
    eraFa: 'دوره صفوی (سده دهم و یازدهم هجری)',
    readiness: 'playable_3d',
    phaseOrder: 1,
    summaryFa:
      'میدانی بزرگ و تاریخی با طاق‌نماهای کاشی فیروزه‌ای، عمارت عالی‌قاپو و سنت معماری مکتب اصفهان.',
    unlockHintFa:
      'با تکمیل مأموریت آغازین «به سرزمین میراث خوش آمدید» و رسیدن به امتیاز میراث ۳۰ باز می‌شود.',
    verifiedHistoryFa:
      'این مجموعه در دوران صفوی با تناسبات دقیق طاق‌نماها، آجرچینی و کاشی‌کاری هفت‌رنگ و معرق لعاب‌دار پیرامون حوض و فضای آیینی طراحی شد.',
    gameReconstructionNoteFa:
      'بازسازی بازی: غرفه فیروزه‌ای شمال‌غرب نقشه نماینده فشرده‌شده از معماری صفوی برای آزمایش اصالت مصالح لعاب‌دار است.',
    architecturalProfileFa: 'کاشی لعاب‌دار فیروزه‌ای، آجر پخته سنتی و ملات گچ و آهک',
    encyclopediaEntryIds: ['enc_naqsh_e_jahan'],
    spawnPos: { x: -34, y: 5, z: -30 },
    bounds: { minX: -58, maxX: -24, minZ: -58, maxZ: -24 },
    defaultUnlocked: false,
    has3DSector: true,
  },
  {
    id: 'bam',
    nameFa: 'ارگ بم',
    provinceFa: 'استان کرمان',
    eraFa: 'از دوره اشکانی و ساسانی تا دوره اسلامی',
    readiness: 'playable_3d',
    phaseOrder: 1,
    summaryFa:
      'بزرگ‌ترین سازه خشتی جهان با برج‌وباروهای لایه‌لایه، دروازه‌های دفاعی و معماری بومی خشت و گل.',
    unlockHintFa: 'با ساخت یا ارتقای ۲ بنا در آبادی و جمع‌آوری خشت و گل باز می‌شود.',
    verifiedHistoryFa:
      'حصار و ارگ بم با لایه‌های خشت خام، چینه و الیاف گیاهی شکل گرفته و حفظ آن به اندود دوره‌ای کاهگل و پرهیز از مصالح سخت غیرهم‌جنس وابسته است.',
    gameReconstructionNoteFa:
      'بازسازی بازی: برج‌وباروی جنوب‌شرق نقشه بخش دفاعی ارگ بم را برای مرمت خشتی و پایش کاهگل بازنمایی می‌کند.',
    architecturalProfileFa: 'خشت خام مسلح به الیاف، چینه و اندود حفاظتی کاهگل',
    encyclopediaEntryIds: ['enc_bam_citadel', 'enc_kahgel_conservation'],
    spawnPos: { x: 34, y: 5, z: 30 },
    bounds: { minX: 24, maxX: 58, minZ: 24, maxZ: 58 },
    defaultUnlocked: false,
    has3DSector: true,
  },
  {
    id: 'yazd',
    nameFa: 'بافت تاریخی یزد',
    provinceFa: 'استان یزد',
    eraFa: 'میراث زنده معماری کویری ایران',
    readiness: 'playable_3d',
    phaseOrder: 1,
    summaryFa: 'کوچه‌های خشتی، بادگیرهای خنک‌کننده اقلیم کویری و شبکه قنات‌های تاریخی.',
    unlockHintFa: 'با مرمت ۲ بخش آسیب‌دیده در تخت جمشید باز می‌شود.',
    verifiedHistoryFa:
      'بافت تاریخی یزد با بادگیرهای چهارطرفه، ساباط‌ها و بام‌های کاهگلی نمونه‌ای برجسته از مهندسی اقلیمی پایدار در فلات مرکزی ایران است.',
    gameReconstructionNoteFa:
      'بازسازی بازی: خانه خشتی و بادگیر جنوب‌غرب نقشه برای آشنایی با خنک‌سازی طبیعی و عایق‌کاری کاهگل ساخته شده است.',
    architecturalProfileFa: 'خشت و گل کویری، آجر سنتی و تیرچه‌های چوبی',
    encyclopediaEntryIds: ['enc_yazd_heritage', 'enc_kahgel_conservation'],
    spawnPos: { x: -34, y: 5, z: 30 },
    bounds: { minX: -58, maxX: -24, minZ: 24, maxZ: 58 },
    defaultUnlocked: false,
    has3DSector: true,
  },
  {
    id: 'chogha_zanbil',
    nameFa: 'زیگورات چغازنبیل',
    provinceFa: 'استان خوزستان — شوش',
    eraFa: 'دوره ایلام میانه (حدود ۱۲۵۰ پیش از میلاد)',
    readiness: 'planned_3d',
    phaseOrder: 2,
    summaryFa:
      'نیایشگاه پلکانی ساخته‌شده با آجرهای کتیبه‌دار به دستور اونتاش ناپیریشا؛ از کهن‌ترین زیگورات‌های برجا مانده.',
    unlockHintFa: 'با کشف ۴ نقطه باستان‌شناسی و رسیدن به سطح ۲ آبادی باز می‌شود.',
    verifiedHistoryFa:
      'معماران ایلامی در چغازنبیل هسته بنا را از خشت خام مسلح به الیاف و کاه ساختند و پوسته بیرونی را با آجر پخته کتیبه‌دار، آجر لعاب‌دار و ملات قیر ضدآب (ناودان‌های آجری) پوشاندند.',
    gameReconstructionNoteFa:
      'برنامه توسعه فاز ۲: ساختار مختصات چانک، مصالح دوگانه (خشت هسته در برابر آجر پخته و لعاب‌دار نما) و پرونده علمی این سایت آماده اتصال به سازنده سه‌بعدی است.',
    architecturalProfileFa: 'هسته خشت مسلح به کاه + پوسته آجر پخته کتیبه‌دار و لعاب‌دار با عایق قیر',
    encyclopediaEntryIds: ['enc_chogha_zanbil'],
    spawnPos: { x: -78, y: 6, z: 0 },
    bounds: { minX: -96, maxX: -66, minZ: -18, maxZ: 18 },
    defaultUnlocked: false,
    has3DSector: false,
    futureBlueprint: {
      chunkBuilderId: 'sector_chogha_zanbil_v1',
      targetCenter: { x: -80, z: 0 },
      plannedMaterials: ['mud_brick', 'traditional_brick', 'turquoise_tile', 'clay'],
      structuralDistinctionFa:
        'تفکیک مهندسی ایلامی: هسته باربر از خشت خام مسلح به کاه در برابر جداره بیرونی از آجر پخته و آجر لعاب‌دار مقاوم در برابر رطوبت.',
      plannedEngineeringMechanicFa:
        'پازل لایه‌بندی پوسته زیگورات و آب‌بندی ناودان‌های آجری با عایق رطوبتی برای جلوگیری از شسته‌شدن هسته خشتی.',
    },
  },
  {
    id: 'hegmataneh',
    nameFa: 'تپه هگمتانه',
    provinceFa: 'استان همدان',
    eraFa: 'دوره ماد و هخامنشی',
    readiness: 'planned_3d',
    phaseOrder: 2,
    summaryFa:
      'پایتخت باستانی مادها با شهرسازی منظم و لایه‌های ارزشمند باستان‌شناسی در دامنه الوند.',
    unlockHintFa: 'با گشودن ۵ مدخل در دانشنامه میراث و امتیاز میراث ۸۰ باز می‌شود.',
    verifiedHistoryFa:
      'کاوش‌های تپه هگمتانه نشان‌دهنده شبکه معابر منظمِ متقاطع با بلوک‌های خشتی، آبراه‌های سنگی شهری و پایه‌ستون‌های سنگی لایه‌های مادی و هخامنشی است.',
    gameReconstructionNoteFa:
      'برنامه توسعه فاز ۲: این محوطه در ثبت‌سایت بازی دارای پروفایل چینه‌شناسی و طرح شهرسازی منظم برای افزودن بخش سه‌بعدی مستقل در گام بعدی است.',
    architecturalProfileFa: 'شبکه خیابان‌های منظم خشتی، پی‌های سنگی و آبراه‌های زیرکف',
    encyclopediaEntryIds: ['enc_hegmataneh'],
    spawnPos: { x: 0, y: 5, z: -78 },
    bounds: { minX: -20, maxX: 20, minZ: -96, maxZ: -66 },
    defaultUnlocked: false,
    has3DSector: false,
    futureBlueprint: {
      chunkBuilderId: 'sector_hegmataneh_v1',
      targetCenter: { x: 0, z: -80 },
      plannedMaterials: ['mud_brick', 'raw_stone', 'achaemenid_stone', 'cobble_path'],
      structuralDistinctionFa:
        'تفکیک چینه‌نگاری تپه: تمایز دیوارهای خشتی منظم شبکه شهری از پی‌های سنگی و پایه‌ستون‌های دوره هخامنشی در لایه‌های بالایی.',
      plannedEngineeringMechanicFa:
        'بازخوانی و حفاظت لایه‌های هم‌زمان معماری شهری و شبکه آبراهه‌های معابر بدون آسیب به ترانشه‌های کاوش.',
    },
  },
];

export const SITE_REGISTRY_MAP: Record<RegionId, SiteRegistryEntry> = SITE_REGISTRY.reduce(
  (acc, entry) => {
    acc[entry.id] = entry;
    return acc;
  },
  {} as Record<RegionId, SiteRegistryEntry>,
);

export function getSiteEntry(regionId: RegionId): SiteRegistryEntry {
  return SITE_REGISTRY_MAP[regionId] ?? SITE_REGISTRY[0];
}

export function canTeleportToSite(regionId: RegionId): boolean {
  const entry = SITE_REGISTRY_MAP[regionId];
  return Boolean(entry && entry.readiness === 'playable_3d' && entry.has3DSector);
}

export function getSiteReadinessLabelFa(readiness: SiteReadinessPhase): string {
  switch (readiness) {
    case 'playable_3d':
      return 'بخش سه‌بعدی فعال';
    case 'planned_3d':
      return 'پرونده معماری · آماده فاز سه‌بعدی';
    case 'codex_only':
      return 'ثبت پژوهشی در دانشنامه';
  }
}

export function deriveRegionsFromRegistry(): RegionDef[] {
  return SITE_REGISTRY.map((s) => ({
    id: s.id,
    nameFa: s.nameFa,
    provinceFa: s.provinceFa,
    eraFa: s.eraFa,
    readiness: s.readiness,
    summaryFa: s.summaryFa,
    unlockHintFa: s.unlockHintFa,
    spawnPos: s.spawnPos,
    bounds: s.bounds,
    defaultUnlocked: s.defaultUnlocked,
    has3DSector: s.has3DSector,
  }));
}
