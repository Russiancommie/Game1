import type { CampaignScenario, GEvent, GameState, Opt, StatKey } from "../types";
import { ALL_CAMPAIGNS } from "./campaigns";

const SPECIAL_CAMPAIGNS = new Set(["iraq-war", "afghanistan-war", "syria-war", "iran-election-crisis"]);
const AFGHAN_NORTH_FACTIONS = new Set(["karzai", "northern-alliance"]);
const AFGHAN_TALIBAN_FACTIONS = new Set(["kabul", "national-taliban"]);
const routeFlag = (campaignId: string, route: "recovery" | "security") => `uran_${campaignId}_${route}`;
const branchName = (route: "recovery" | "security") => route === "recovery" ? "восстановления и переговоров" : "безопасности и консолидации";

function campaignResolved(s: GameState, id: string) {
  const progress = s.campaigns[id];
  return progress?.status === "resolved" && !!progress.result;
}

function addRouteOptions(campaign: CampaignScenario, recoveryText: string, securityText: string): Opt[] {
  return [
    { t: recoveryText, e: { lv: 1, pr: 1, [`flag.${routeFlag(campaign.id, "recovery")}`]: 1 } },
    { t: securityText, e: { stb: 1, ml: 1, [`flag.${routeFlag(campaign.id, "security")}`]: 1 } },
  ];
}

function settlement(
  countryId: string,
  government: string,
  leader: string,
  ideology: string,
  summary: string,
) {
  return { countryId, government, leader, ideology, summary };
}

function specialOpening(campaign: CampaignScenario): Opt[] {
  const progress = (s: GameState) => s.campaigns[campaign.id];
  const resultIs = (s: GameState, ...ids: string[]) => ids.includes(progress(s)?.result?.factionId ?? "");
  const route = (path: "recovery" | "security") => routeFlag(campaign.id, path);

  if (campaign.id === "iraq-war") {
    const baath = settlement("IQ", "Баасистская республика Ирак после победы над коалицией (альтернативная ветка)", "Иззат Ибрагим ад-Дури", "Иракский баасизм", "Военная поддержка помогла баасистской сети удержать Багдад и вытеснить силы вторжения в сценарии альтернативной истории.");
    return [
      { t: "После военной победы баасистов закрепить новое командование и восстановить армию", e: { ml: 2, stb: 1, [`flag.${route("security")}`]: 1 }, req: (s) => resultIs(s, "baath"), r: "Доступно, если в кампании победила баасистская фракция.", settlement: baath },
      { t: "Заключить соглашение о переходе и амнистии с иракскими общинами", e: { un: 2, fr: 1, [`flag.${route("recovery")}`]: 1 }, req: (s) => !resultIs(s, "baath"), r: "Альтернативный путь для результата без реставрации Баас." },
    ];
  }

  if (campaign.id === "syria-war") {
    const baath = settlement("SY", "Сирийская Арабская Республика под управлением партии Баас", "Башар Асад", "Сирийский баасизм", "Альтернативная линия: правительство удержало власть после победы в гражданской войне; этот результат расходится с падением режима в декабре 2024 года.");
    return [
      { t: "Сохранить баасистское правительство и открыть ограниченный конституционный диалог", e: { stb: 1, un: 1, [`flag.${route("recovery")}`]: 1 }, req: (s) => resultIs(s, "assad"), settlement: baath },
      { t: "Закрепить переходную администрацию и начать переговоры о новом устройстве Сирии", e: { fr: 1, pr: 1, [`flag.${route("security")}`]: 1 }, req: (s) => !resultIs(s, "assad"), r: "Политический переход остаётся альтернативным исходом к реальным событиям." },
    ];
  }

  if (campaign.id === "afghanistan-war") {
    return [
      {
        t: "Северный альянс: провести конкурентные выборы и поддержать коалицию Абдуллы Абдуллы",
        e: { fr: 1, pr: 1, [`flag.${route("recovery")}`]: 1 },
        req: (s) => resultIs(s, ...AFGHAN_NORTH_FACTIONS), c: 2,
        r: "Избирательный исход зависит от текущих свобод, единства фракций и выбранной кампанийной ветки.",
        settlement: settlement("AF", "Коалиционное правительство Афганистана после конкурентных выборов", "Абдулла Абдулла", "Федерализм и гражданский национализм", "После победы Северного альянса игрок может направить политический капитал на выборы и состав коалиционного кабинета; это альтернативная ветка."),
      },
      {
        t: "Северный альянс: поддержать Хамида Карзая на выборах и сохранить региональные гарантии",
        e: { un: 1, stb: 1, [`flag.${route("security")}`]: 1 },
        req: (s) => resultIs(s, ...AFGHAN_NORTH_FACTIONS) && s.st.fr < 48,
        settlement: settlement("AF", "Парламентская республика Афганистан с региональной автономией", "Хамид Карзай", "Афганский гражданский федерализм", "Результат выборов определяется коалицией победителей; вариант сохраняет парламентские институты и широкую автономию провинций."),
      },
      {
        t: "Талибан у власти: поддержать военный переворот Фронта национального сопротивления",
        e: { ml: 2, stb: -1, [`flag.${route("security")}`]: 1 },
        req: (s) => resultIs(s, ...AFGHAN_TALIBAN_FACTIONS) && s.st.ml >= 30,
        c: 4,
        r: "Условие: военный потенциал страны не ниже 30. Это игровая контрфактическая операция; в реальной истории такого переворота не было.",
        settlement: settlement("AF", "Переходная республика Афганистан после военного переворота (альтернативная ветка)", "Ахмад Масуд и совет национального сопротивления", "Афганский республиканизм и федерализм", "При достаточном военном ресурсе игрок поддерживает переворот против эмирата талибов и формирование переходного совета; это альтернативная история."),
      },
      {
        t: "Талибан у власти: сохранить эмират и добиваться соглашения о представительстве провинций",
        e: { stb: 1, un: 1, [`flag.${route("recovery")}`]: 1 },
        req: (s) => resultIs(s, ...AFGHAN_TALIBAN_FACTIONS) && s.st.ml < 30,
        r: "Если военный потенциал ниже порога переворота, доступен переговорный вариант.",
      },
      {
        t: "Согласовать афганское правительство национального единства и местное прекращение огня",
        e: { un: 2, pr: 1, [`flag.${route("recovery")}`]: 1 },
        req: (s) => !resultIs(s, ...AFGHAN_NORTH_FACTIONS, ...AFGHAN_TALIBAN_FACTIONS),
        r: "Ветка для результатов, не относящихся напрямую к Северному альянсу или талибам.",
      },
    ];
  }

  if (campaign.id === "iran-election-crisis") {
    const green = settlement("IR", "Исламская Республика Иран после пересмотренных выборов", "Мир-Хосейн Мусави", "Иранский электоральный реформизм", "Альтернативный исход: проверка итогов приводит к новому голосованию и расширению парламентских гарантий.");
    return [
      { t: "Зелёное движение победило: направить ресурсы на прозрачные выборы и переговоры о кабинете", e: { fr: 2, un: 1, [`flag.${route("recovery")}`]: 1 }, req: (s) => resultIs(s, "mousavi", "karroubi"), c: 3, settlement: green },
      { t: "Действующая администрация сохранила власть: предложить ограниченную избирательную реформу", e: { pr: 1, fr: 1, [`flag.${route("recovery")}`]: 1 }, req: (s) => resultIs(s, "ahmadinejad", "moderates"), settlement: settlement("IR", "Исламская Республика Иран с расширенным парламентским надзором", "Али Лариджани", "Иранский конституционный прагматизм", "Ограниченная реформа избирательных процедур разряжает кризис без смены государственного строя; альтернативная ветка.") },
      { t: "Передать спор о выборах совету национального диалога и независимых посредников", e: { un: 1, pr: 1, [`flag.${route("security")}`]: 1 }, req: (s) => !resultIs(s, "mousavi", "karroubi", "ahmadinejad", "moderates"), settlement: settlement("IR", "Переходный совет национального диалога Ирана", "Мохаммад Хатами", "Иранский гражданский плюрализм", "Независимая комиссия проверяет выборы и ведёт переговоры о безопасном политическом переходе; альтернативная ветка.") },
    ];
  }

  return addRouteOptions(campaign, "Вложиться в восстановление и переговоры", "Укрепить безопасность и институты");
}


function specialFollowup(campaign: CampaignScenario): GEvent {
  const metric: StatKey = campaign.id === "afghanistan-war" ? "ml" : campaign.id === "iran-election-crisis" ? "fr" : "stb";
  const threshold = campaign.id === "afghanistan-war" ? 35 : campaign.id === "iran-election-crisis" ? 42 : 45;
  const meterLabel: Record<StatKey, string> = { ap: "рейтинг", pc: "политический капитал", fd: "бюджет", un: "единство", stb: "стабильность", ec: "экономика", lv: "уровень жизни", ml: "военный потенциал", pr: "престиж", fr: "свободы", co: "коррупция" };
  const recovery = routeFlag(campaign.id, "recovery");
  const security = routeFlag(campaign.id, "security");
  const isAfghanistan = campaign.id === "afghanistan-war";
  const isSyria = campaign.id === "syria-war";
  const isIran = campaign.id === "iran-election-crisis";
  const isIraq = campaign.id === "iraq-war";

  let title = `${campaign.title}: следующий политический раунд`;
  let text = `После исхода кампании «${campaign.title}» государство возглавляет {LEADER}; кабинет — {GOVERNMENT}. Дальнейший курс зависит от показателя «${meterLabel[metric]}» ({STAT_${metric}}) и выбранной линии.`;
  let opts: Opt[] = [
    { t: "Поддержать переговоры, гражданское восстановление и контроль бюджета", e: { un: 1, lv: 1, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 } },
    { t: "Сохранить единую систему командования и поэтапно ограничить чрезвычайные полномочия", e: { stb: 1, ml: 1, [`flag.uran_${campaign.id}_followup`]: 1 } },
  ];

  if (isAfghanistan) {
    title = "Афганистан: выборы, региональные гарантии и армейский баланс";
    text = "После окончания кампании «Война в Афганистане» правительство возглавляет {LEADER}. Текущий военный потенциал: {STAT_ml}. Выборы, коалиционное соглашение или переворот зависят от победившей фракции и показателей страны.";
    opts = [
      { t: "Поддержать парламентские выборы и расширить представительство провинций", e: { fr: 1, un: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => AFGHAN_NORTH_FACTIONS.has(s.campaigns[campaign.id]?.result?.factionId ?? "") || s.settlements.AF?.government.includes("республика") === true, settlement: settlement("AF", "Коалиционная парламентская республика Афганистан", "Абдулла Абдулла", "Федерализм и гражданский национализм", "После победы Северного альянса игрок определяет состав кабинета через выборы; альтернативная политическая ветка.") },
      { t: "При достаточном военном потенциале поддержать переворот против руководства эмирата", e: { ml: 1, stb: -1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => AFGHAN_TALIBAN_FACTIONS.has(s.campaigns[campaign.id]?.result?.factionId ?? "") && s.settlements.AF?.government.includes("Эмират") === true && s.st.ml >= threshold, c: 4, settlement: settlement("AF", "Переходная республика после военного переворота (альтернативная ветка)", "Ахмад Масуд и совет национального сопротивления", "Афганский республиканизм", "Военный потенциал выше порога позволяет игроку поддержать антиталибский переворот; это контрфактический исход.") },
      { t: "Ниже порога военного потенциала — открыть переговоры и сохранить действующую администрацию", e: { un: 1, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => AFGHAN_TALIBAN_FACTIONS.has(s.campaigns[campaign.id]?.result?.factionId ?? "") && s.settlements.AF?.government.includes("Эмират") === true && s.st.ml < threshold, settlement: settlement("AF", "Исламский Эмират Афганистан с региональным переговорным советом", "Мулла Абдул Гани Барадар", "Национальный политический ислам", "Игрок выбирает переговорный исход вместо военной операции; альтернативная ветка.") },
    ];
  } else if (isSyria) {
    title = "Сирия: закрепление баасистского исхода или переходный договор";
    text = "После победы в кампании «Гражданская война в Сирии» правительство возглавляет {LEADER}. Уровень стабильности — {STAT_stb}; именно он определяет, возможна ли административная реформа или только силовая консолидация.";
    opts = [
      { t: "Если Баас удержала власть: открыть контролируемые выборы и амнистию", e: { fr: 1, un: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId === "assad" && s.st.stb >= threshold, settlement: settlement("SY", "Сирийская Арабская Республика с ограниченными конкурентными выборами", "Башар Асад", "Сирийский баасизм и управляемый парламентаризм", "Баас сохраняет власть, но допускает выборы, амнистию и постепенное восстановление гражданских институтов; альтернативный исход.") },
      { t: "Если Баас удержала власть, усилить силовой аппарат при низкой стабильности", e: { stb: 1, fr: -2, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId === "assad" && s.st.stb < threshold, settlement: settlement("SY", "Сирийская Арабская Республика под расширенным чрезвычайным управлением", "Башар Асад", "Сирийский баасизм", "Низкая стабильность толкает правительство к силовой консолидации, а не к реформе; альтернативная ветка.") },
      { t: "Поддержать переходную конституцию и широкое представительство общин", e: { un: 2, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId !== "assad", settlement: settlement("SY", "Переходная Сирийская республика национального единства", "Переходный совет Дамаска", "Сирийский гражданский плюрализм", "Победившие оппозиционные и региональные силы договариваются о переходной конституции.") },
    ];
  } else if (isIraq) {
    title = "Ирак после кампании: армия, восстановление и политический переход";
    text = "Исход войны в Ираке привёл к правительству во главе с {LEADER}. Бюджет: {STAT_fd}; военный потенциал: {STAT_ml}. Высокие ресурсы позволяют профинансировать реформу армии, дефицит — выбрать переговорный вариант.";
    opts = [
      { t: "После победы Баас: восстановить регулярную армию и включить бывших офицеров", e: { ml: 2, stb: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId === "baath" && (s.st.fd >= 100 || s.st.ml >= 45), settlement: settlement("IQ", "Баасистская республика Ирак с восстановленной регулярной армией (альтернативная ветка)", "Иззат Ибрагим ад-Дури", "Иракский баасизм", "Военная победа над коалицией сопровождается реорганизацией армии; исторически баасистский режим был свергнут в 2003 году.") },
      { t: "После победы Баас при ограниченных ресурсах начать переговоры с общинами", e: { un: 1, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId === "baath" && s.st.fd < 100 && s.st.ml < 45, settlement: settlement("IQ", "Переходное правительство национального примирения Ирака", "Иззат Ибрагим ад-Дури", "Иракский государственный национализм", "Ограниченные ресурсы вынуждают победившую баасистскую фракцию искать договор с общинами; альтернативная ветка.") },
      { t: "При исходе без победы Баас поддержать конституционный договор и передачу власти гражданским", e: { fr: 1, un: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.campaigns[campaign.id]?.result?.factionId !== "baath", settlement: settlement("IQ", "Федеративная парламентская республика Ирак", "Нури аль-Малики", "Иракский парламентаризм", "Послевоенная администрация укрепляет парламент и распределяет полномочия между общинами.") },
    ];
  } else if (isIran) {
    title = "Иран: следующий этап электорального кризиса";
    text = "После кризиса 2009 года государство возглавляет {LEADER}; текущие свободы — {STAT_fr}, единство — {STAT_un}. При достаточных свободах доступны конкурентные выборы, при низком показателе — только переговоры о гарантиях.";
    opts = [
      { t: "При свободах не ниже 40 провести повторное голосование под независимым наблюдением", e: { fr: 2, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.st.fr >= 40, c: 3, settlement: settlement("IR", "Исламская Республика Иран после повторных конкурентных выборов", "Мир-Хосейн Мусави", "Иранский электоральный реформизм", "Независимое наблюдение меняет правила выборов и позволяет оппозиции участвовать; альтернативный исход.") },
      { t: "При низких свободах договориться о проверке результатов и освобождении задержанных", e: { un: 1, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.st.fr < 40, settlement: settlement("IR", "Исламская Республика Иран с советом национального диалога", "Мохаммад Хатами", "Иранский конституционный прагматизм", "Низкий уровень свобод затрудняет немедленные выборы; стороны начинают с проверки результатов и гарантий безопасности.") },
    ];
  }

  return {
    id: `uran_${campaign.id}_aftermath`,
    cat: "Альтернативная история · показатели",
    title,
    text,
    campaignId: campaign.id,
    trigger: (s) => campaignResolved(s, campaign.id) && (!!s.flags[recovery] || !!s.flags[security]),
    opts,
  };
}

function specialOpeningEvent(campaign: CampaignScenario): GEvent {
  return {
    id: `uran_${campaign.id}_result`,
    cat: "Альтернативная история · исход кампании",
    title: `${campaign.title}: политические последствия`,
    text: `Кампания завершилась. Новый кабинет: {GOVERNMENT}; лидер: {LEADER}; курс: {IDEOLOGY}. Уровни стабильности ({STAT_stb}), свобод ({STAT_fr}) и военного потенциала ({STAT_ml}) определят дальнейшие варианты. Выберите политическую линию; следующий эпизод сработает по выбранному курсу и показателям.`,
    campaignId: campaign.id,
    trigger: (s) => campaignResolved(s, campaign.id),
    opts: specialOpening(campaign),
  };
}

function genericOpeningEvent(campaign: CampaignScenario): GEvent {
  return {
    id: `uran_${campaign.id}_result`,
    cat: "Альтернативная история · исход кампании",
    title: `${campaign.title}: послевоенный курс`,
    text: `После исхода кампании «${campaign.title}» правительство возглавляет {LEADER}. Текущий кабинет: {GOVERNMENT}; устойчивость — {STAT_stb}, военный потенциал — {STAT_ml}. Решите, на чём сосредоточить первые месяцы: на восстановлении и переговорах или на безопасности и консолидации.`,
    campaignId: campaign.id,
    trigger: (s) => campaignResolved(s, campaign.id),
    opts: addRouteOptions(campaign, "Направить ресурсы на восстановление, выборы и переговоры", "Укрепить силовые структуры и удержать единое командование"),
  };
}

function indicatorFor(campaign: CampaignScenario, index: number): { key: StatKey; label: string; threshold: number } {
  const military: StatKey[] = ["ml", "stb", "un"];
  const political: StatKey[] = ["fr", "un", "ap"];
  const key = (campaign.kind === "war" ? military : political)[index % 3];
  const labels: Record<StatKey, string> = { ap: "рейтинг", pc: "политический капитал", fd: "бюджет", un: "единство", stb: "стабильность", ec: "экономика", lv: "уровень жизни", ml: "военный потенциал", pr: "престиж", fr: "свободы", co: "коррупция" };
  return { key, label: labels[key], threshold: 42 + (index % 5) * 4 };
}

function metricFollowup(campaign: CampaignScenario, index: number, high: boolean): GEvent {
  const { key, label, threshold } = indicatorFor(campaign, index);
  const recovery = routeFlag(campaign.id, "recovery");
  const security = routeFlag(campaign.id, "security");
  const routeCondition = (s: GameState) => !!s.flags[recovery] || !!s.flags[security];
  const highCondition = (s: GameState) => s.st[key] >= threshold;
  const regimeRoute = (s: GameState) => !!s.flags[security];
  const title = high
    ? `${campaign.title}: окно для политического урегулирования`
    : `${campaign.title}: кризис ресурсов и легитимности`;
  const text = high
    ? `После кампании «${campaign.title}» уровень показателя «${label}» достиг {STAT_${key}} и находится не ниже порога ${threshold}. Правительство {GOVERNMENT} может использовать этот запас для восстановления, выборов и переговоров.`
    : `После кампании «${campaign.title}» показатель «${label}» составляет {STAT_${key}}, то есть ниже порога ${threshold}. Лидер {LEADER} должен выбрать между экономией сил и жёсткой консолидацией.`;
  const opts: Opt[] = high
    ? [
        { t: "Профинансировать восстановление и публичный контроль соглашений", e: { fd: -12, un: 1, pr: 1, [`flag.uran_${campaign.id}_followup`]: 1 } },
        { t: "При высоком запасе стабильности назначить открытые выборы и наблюдателей", e: { fr: 1, ap: 1, [`flag.uran_${campaign.id}_followup`]: 1 }, req: (s) => s.st.fr >= 35 },
      ]
    : [
        { t: "Открыть переговоры с регионами и сократить военные расходы", e: { un: 1, lv: 1, ml: -1, [`flag.uran_${campaign.id}_followup`]: 1 } },
        { t: "Закрепить контроль силовым аппаратом и отложить выборы", e: { stb: 1, fr: -2, [`flag.uran_${campaign.id}_followup`]: 1 }, req: regimeRoute },
      ];
  return {
    id: `uran_${campaign.id}_metric_${high ? "high" : "low"}`,
    cat: "Альтернативная история · показатели",
    title,
    text,
    campaignId: campaign.id,
    trigger: (s) => campaignResolved(s, campaign.id) && routeCondition(s) && (high ? highCondition(s) : !highCondition(s)),
    opts,
  };
}

const extraEvents: GEvent[] = [];
ALL_CAMPAIGNS.forEach((campaign, index) => {
  extraEvents.push(SPECIAL_CAMPAIGNS.has(campaign.id) ? specialOpeningEvent(campaign) : genericOpeningEvent(campaign));
  if (SPECIAL_CAMPAIGNS.has(campaign.id)) extraEvents.push(specialFollowup(campaign));
  else {
    extraEvents.push(metricFollowup(campaign, index, true));
    extraEvents.push(metricFollowup(campaign, index, false));
  }
});

if (extraEvents.length !== 137) {
  throw new Error(`Alpha 0.5.0 must define exactly 137 branching events; found ${extraEvents.length}.`);
}

export const URAN_EVENTS = extraEvents;
