(function () {
  'use strict';

  // =========================================================================
  // 1. ISOLATED STORAGE (100% safe for multi-app GitHub Pages domains)
  // =========================================================================
  const STORAGE_PREFIX = 'vanilka_blindjack_v1_';
  const KEYS = {
    USED: STORAGE_PREFIX + 'used_cards',
    CUSTOM: STORAGE_PREFIX + 'custom_cards',
    SOUND: STORAGE_PREFIX + 'sound',
    HAPTICS: STORAGE_PREFIX + 'haptics',
    THEME: STORAGE_PREFIX + 'theme',
    WAKELOCK: STORAGE_PREFIX + 'wakelock',
    RELOAD_GUARD: STORAGE_PREFIX + 'reload_guard',
    LANG: STORAGE_PREFIX + 'lang',
    SESSION: STORAGE_PREFIX + 'active_session',
  };

  const TAB_ACTIVE_KEY = 'vanilka_blindjack_tab_active';
  const REINSTALLED_KEY = 'vanilka_blindjack_reinstalled';

  function safeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  function sessionFlagGet(key) {
    try {
      return sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function sessionFlagSet(key, val) {
    try {
      sessionStorage.setItem(key, val);
    } catch (_) {}
  }

  function sessionFlagRemove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (_) {}
  }

  // =========================================================================
  // 2. DATA, TEAM PALETTE & BILINGUAL TRANSLATIONS (RU / EN)
  // =========================================================================
  const DATA = window.BLIND_JACK_DATA || { OFFICIAL_DECK: [], OFFICIAL_DISTRIBUTION: {} };
  const TEAM_THEMES = [
    { id: 'plum', hex: '#7C56B5', text: '#5D3C91' },
    { id: 'tangerine', hex: '#E06224', text: '#B34914' },
    { id: 'teal', hex: '#128E88', text: '#0B6B66' },
    { id: 'berry', hex: '#CC325A', text: '#9E1E3F' },
  ];
  const DEFAULT_NAMES = {
    ru: ['Команда 1', 'Команда 2', 'Команда 3', 'Команда 4'],
    en: ['Team 1', 'Team 2', 'Team 3', 'Team 4'],
  };

  function formatOrdinal(n, lang) {
    if (lang === 'ru') return n + '-е';
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return n + 'th';
  }

  function formatStoppedOrd(n, lang) {
    return lang === 'ru' ? n + '-ми' : formatOrdinal(n, 'en');
  }

  function formatNum(n) {
    return n === 6 || n === 9 ? n + '.' : String(n);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cardQ(card, lang) {
    return lang === 'en' && card.questionEn ? card.questionEn : card.question;
  }

  function cardFact(card, lang) {
    return lang === 'en' && card.factEn ? card.factEn : card.fact;
  }

  function isValidSessionObj(s) {
    return !!(
      s &&
      (s.screen === 'playing' || s.screen === 'finale' || s.screen === 'verdict') &&
      Array.isArray(s.teams) &&
      s.teams.length > 0 &&
      Array.isArray(s.gameDeck) &&
      s.gameDeck.length > 0
    );
  }

  const I18N = {
    ru: {
      appTitle: 'Блайнд Джек',
      docTitle: 'Блайнд Джек — Настольная игра',
      offlineMsg: 'Автономный режим — работает без интернета',
      settingsAria: 'Настройки',
      homeTagline: 'Вопросы с ответами от 0 до 10. Соберите сумму ближе к 21 вслепую!',
      homeMeta: (rem, tot) => `12+ · 2–4 команды · <strong>${rem}</strong> из ${tot} новых карт`,
      continueGame: 'Продолжить игру',
      continueMeta: (r, team, left, screen) =>
        screen === 'finale' || screen === 'verdict'
          ? `Вскрытие карт · ${team}`
          : `Раунд ${r} · ${team} · карт: ${left}`,
      newGame: 'Новая игра',
      startGameBtn: 'Начать игру',
      deleteSaveAria: 'Удалить начатую игру',
      deleteSaveTitle: 'Удалить начатую партию?',
      deleteSaveDesc:
        'Сохранённый прогресс текущей игры будет удалён. Свои карты и настройки останутся на месте.',
      deleteConfirm: 'Удалить игру',
      cancel: 'Отмена',
      rulesBtn: 'Правила',
      boxBtn: 'Коробка карт',

      // Setup wizard
      stepOf: (cur, tot) => `Шаг ${cur} из ${tot}`,
      teamsTitle: 'Команды',
      teamsHint: 'Рекомендуется до 3 игроков в команде. Для компании больше 6 человек выберите 3 или 4 команды.',
      back: 'Назад',
      nextMode: 'Далее: Режим',
      modeTitle: 'Режим игры',
      classicTitle: 'Обычная партия',
      classicDesc: 'Одна быстрая игра из 20 карт. Побеждает сумма ближе всего к 21 без перебора.',
      superTitle: 'Супер Блайнд Джек',
      superDesc: 'Серия до 3 очков. За ровно 21 — бонус +2 очка или мгновенная победа.',
      exact21Label: 'Бонус за ровно 21:',
      exact21Two: '+2 очка',
      exact21Instant: 'Сразу победа',
      setupSummary: (cnt, rem) => `${cnt} команды · ${rem} новых карт в коробке`,
      startParty: 'Начать партию',

      // Gameplay
      roundDeck: (r, left) => `Раунд ${r} · Осталось ${left}`,
      secretTitle: 'Секретный показ',
      cardsTaken: (n) => `Карт: ${n}`,
      teamGuessTag: (n) => `Назвали: ${n}`,
      tracksBtn: 'Шкалы',
      cardHintQ: 'Ответ — целое число от 0 до 10',
      cardHintHidden: 'Экран скрыт от активной команды',
      realAnswerCaption: 'Точный ответ',
      guessPrompt: 'Предполагаемый ответ:',
      nowEst: (n) => `Сейчас ~${n}`,
      avg5: 'ср. 5',
      takeBtn: 'Взять карту',
      stopShort: 'Стоп',
      stopLockedToast: 'Остановиться можно с 3-го раунда (после 2 взятых карт)',
      passToOpponents: (opp, act) =>
        `Передайте экран <strong>${escapeHtml(opp)}</strong>. Команда <strong>${escapeHtml(act)}</strong> не смотрит!`,
      holdPeek: 'Удерживайте, чтобы увидеть ответ',
      releaseHide: 'Ответ открыт — отпустите палец',
      peekDone: 'Соперники увидели ответ',
      releaseHint: 'Отпустите — карта сразу скроется',
      lockShow: 'Показать без удержания',
      lockHide: 'Скрыть',
      hidePass: 'Скрыть и передать ход',

      // Tracks modal
      tracksTitle: 'Шкалы команд (1–21)',
      activeDot: 'Ход',
      stoppedTag: (o) => `Стоп (${formatOrdinal(o, 'ru')})`,
      seriesTag: (s) => `Серия ${s}/3`,
      estLine: (v) => `Оценка: ~${v} из 21`,
      bustRisk: 'Риск перебора',
      near21: 'Близко к 21',
      moveHint: 'Двигайте жетон',
      teamCardsTitle: (n) => `Карты: ${n}`,
      noCardsYet: 'У команды пока нет взятых карт.',
      cardsUpNote: 'Карты лежат вопросом вверх. Реальные значения откроются в финале!',
      cardRound: (i, r) => `Карта #${i} · Раунд ${r}`,
      estShort: 'Оценка',

      // Finale
      revealHeader: 'Вскрытие карт',
      stoppedEst: (o, e) => `Остановились ${formatStoppedOrd(o, 'ru')} · Оценка была ~${e}`,
      bustLabel: 'ПЕРЕБОР (>21)',
      exact21Sum: 'РОВНО 21!',
      finalSum: 'Итоговая сумма',
      openedOf: (a, b) => `Открыто ${a} из ${b}`,
      tapFlip: 'Открыть',
      factLink: 'Факт ›',
      guessedShort: (v) => `Назвали ${v}`,
      openNextCard: 'Открыть карту',
      openTeamBtn: 'Всю команду',
      openAllBtn: 'Открыть все',
      toVerdictBtn: 'Итоги партии',
      factModalTitle: 'Подробности карты',
      noFactText: 'Дополнительного пояснения к этой карте нет.',

      // Verdict
      bustBadge: 'Конец партии · Перебор',
      exact21Badge: 'Ровно 21 · Блайнд Джек!',
      seriesResults: (n) => `Итоги партии №${n}`,
      classicResults: 'Итоги партии',
      allLostTitle: 'Все проиграли!',
      tieTitle: (names) => `Ничья: ${names}`,
      tieJoin: ' и ',
      winTitle: (n) => `Победа: ${n}`,
      allLostDesc: 'Каждая команда набрала больше 21.',
      tieDesc: 'Команды набрали одинаковую лучшую сумму не выше 21!',
      winDesc: 'Сумма ответов оказалась ближе всех к 21 без перебора.',
      seriesTie: 'Ничья в серии — решающая партия!',
      seriesChamp: (n) => `Чемпион серии: ${n}!`,
      verdictSub: (est, cnt) => `Оценка ~${est} · карт: ${cnt}`,
      newSeries: 'Начать новую серию',
      nextSeries: 'Следующая в серии',
      playAgain: 'Сыграть ещё раз',
      reviewCards: 'Карты и факты',
      toHome: 'На главную',

      // Exit modal (via Logo)
      exitGameTitle: 'Выйти в меню?',
      exitGameDesc: 'Вы можете сохранить текущую партию, чтобы продолжить позже, или завершить её полностью.',
      saveAndHome: 'Сохранить и выйти на главную',
      finishAndDelete: 'Завершить и удалить партию',
      stayInGame: 'Остаться в игре',
      exitSetupTitle: 'Вернуться на главную?',
      exitSetupDesc: 'Вы перейдёте на главный экран приложения.',
      homeLogoTitle: 'Блайнд Джек',
      homeLogoDesc: 'Настольный помощник с полной колодой из 391 карты и автономной работой.',
      openSettings: 'Открыть настройки',
      close: 'Закрыть',

      // Settings modal
      settingsTitle: 'Настройки',
      grpGameplay: 'Игровой процесс',
      setSound: 'Звуковые эффекты',
      setSoundDesc: 'Звуки переворота карт, выбора чисел и победы',
      setHaptics: 'Тактильная отдача',
      setHapticsDesc: 'Лёгкая вибрация при нажатиях и вскрытии карт',
      setTheme: 'Тема оформления',
      themeLight: 'Светлая',
      themeDark: 'Ночная',
      themeAuto: 'Авто',

      grpScreen: 'Экран и сохранность',
      setWakeLock: 'Не выключать экран',
      setWakeLockDescOn: 'Экран остаётся включённым, пока открыто приложение',
      setWakeLockDescUnsupported: 'Ваш браузер не поддерживает блокировку сна экрана',
      setReloadGuard: 'Защита от перезагрузки',
      setReloadGuardDesc: 'Предупреждение при обновлении страницы + автосохранение каждого хода',

      grpPwa: 'Автономная работа и установка',
      pwaInstalledTitle: 'Приложение установлено',
      pwaInstalledDesc: 'Работает в полноэкранном режиме и полностью без интернета.',
      pwaInstallTitle: 'Установить на устройство',
      pwaInstallDesc: 'Добавьте иконку на экран «Домой» для запуска без интернета и рамок браузера.',
      pwaInstallBtn: 'Установить приложение',
      pwaGuideBtn: 'Как установить на телефон',
      reinstallTitle: 'Переустановить с сохранением',
      reinstallDesc:
        'Обновит файлы и офлайн-кеш только этой игры. Текущая партия, свои карты и другие сайты на GitHub Pages не пострадают.',
      reinstallBtn: 'Переустановить программу',
      reinstallingBtn: 'Переустановка...',
      grpRef: 'Справка и колода',

      // iOS / Install guide modal
      installGuideTitle: 'Установка на устройство',
      iosStep1: 'Нажмите кнопку <strong>«Поделиться»</strong> в нижней панели Safari (квадрат со стрелкой вверх).',
      iosStep2: 'Пролистайте меню и выберите <strong>«На экран „Домой“»</strong>.',
      iosStep3: 'Нажмите <strong>«Добавить»</strong> — игра появится как отдельное приложение и будет работать без интернета!',
      otherStep1: 'Откройте меню браузера (три точки или значок установки в адресной строке).',
      otherStep2: 'Выберите <strong>«Установить приложение»</strong> или <strong>«Добавить на главный экран»</strong>.',
      otherStep3: 'После установки «Блайнд Джек» запускается в полноэкранном режиме и работает автономно.',
      gotIt: 'Понятно',

      // Rules / Stats / Box modal
      modalRefTitle: 'Правила и коробка',
      tabRules: 'Правила',
      tabStats: 'Статистика',
      tabBox: (n) => `Коробка (${n})`,
      rulesHtml: `
        <div class="rules-prose">
          <h3>Цель игры</h3>
          <p>Все карты — это вопросы, ответы на которые являются целыми числами от <strong>0 до 10</strong>. Наберите реальную сумму ответов как можно ближе к <strong>21, но не больше!</strong></p>
          <h3>Ход игры</h3>
          <ol>
            <li>В партию замешивается <strong>20 случайных карт</strong> из коробки. Игроки делятся на 2–4 команды.</li>
            <li>Активная команда читает вопрос вслух и выбирает предполагаемый ответ (0–10) — жетон сдвигается на шкале 1–21.</li>
            <li>Экран передаётся <strong>только соперникам</strong>: они удерживают кнопку, чтобы подсмотреть реальный ответ. Активная команда его не знает!</li>
            <li>Карта остаётся перед командой вопросом вверх, и ход переходит следующей команде.</li>
          </ol>
          <h3>Начиная с 3-го раунда</h3>
          <p>С <strong>3-го раунда</strong> (после 2 взятых карт) команда может нажать <strong>«Стоп»</strong> и не брать карту — этот же вопрос остаётся следующей продолжающей команде.</p>
          <h3>Вскрытие и «Супер Блайнд Джек»</h3>
          <p>Когда все остановились, карты открываются в порядке остановки. Побеждает сумма ближе всех к 21 без перебора. В серии до 3 очков: перебор — 0, победа &lt;21 — 1 очко, ровно 21 — 2 очка или сразу победа.</p>
        </div>
      `,
      statsTitle: 'Баланс 391 карты',
      statsSub: 'Симметричное распределение 0–10',
      avgLbl: 'Среднее',
      cardsWord: (n) => `${n}`,
      statsFoot: 'По 17 (0, 10) · По 32 (1, 9) · По 37 (2, 8) · По 43 (3, 7) · По 44 (4, 6) · 45 (5).',
      boxRemLbl: 'Новых карт в коробке',
      boxRemNote: 'Разыгранные карты убираются в конец коробки, чтобы не повторяться.',
      reshuffleBtn: 'Перемешать',
      addTitle: 'Добавить свою карту',
      qLbl: 'Вопрос (ответ от 0 до 10)',
      qPlaceholder: 'Например: Сколько струн у укулеле?',
      aLbl: 'Точный ответ:',
      fLbl: 'Пояснение (необязательно)',
      fPlaceholder: 'Покажется при вскрытии',
      qErr: 'Введите полноценный вопрос (минимум 6 символов).',
      addBtn: 'Добавить в коробку',
      yourCards: (n) => `Свои карты (${n})`,
      customHidden: 'Ответ скрыт · Своя карта',

      // Toasts
      toastReshuffled: 'Коробка из 391 карты пройдена и перемешана заново!',
      toastExhausted: 'Все 20 карт разыграны — переходим к вскрытию!',
      toastStopped: (n) => `${n} остановились — вопрос остаётся на столе!`,
      toastReturned: 'Все карты возвращены в коробку!',
      toastAdded: 'Карта добавлена в коробку!',
      toastRestored: 'Партия восстановлена после перезагрузки',
      toastReinstalled: 'Приложение обновлено — все сохранения на месте!',
      toastSavedExit: 'Партия сохранена — её можно продолжить на главной',
      toastDeletedSave: 'Начатая партия удалена',
      toastOfflineReinstall: 'Для переустановки нужен интернет — офлайн-кеш сохранён.',
    },
    en: {
      appTitle: 'Blind Jack',
      docTitle: 'Blind Jack — Tabletop Game',
      offlineMsg: 'Offline mode — running locally',
      settingsAria: 'Settings',
      homeTagline: 'Trivia answers from 0 to 10. Reach a total closest to 21 in the dark!',
      homeMeta: (rem, tot) => `12+ · 2–4 teams · <strong>${rem}</strong> of ${tot} fresh cards`,
      continueGame: 'Continue Game',
      continueMeta: (r, team, left, screen) =>
        screen === 'finale' || screen === 'verdict'
          ? `Final Reveal · ${team}`
          : `Round ${r} · ${team} · ${left} left`,
      newGame: 'New Game',
      startGameBtn: 'Start Game',
      deleteSaveAria: 'Delete saved game',
      deleteSaveTitle: 'Delete saved game?',
      deleteSaveDesc:
        'Current game progress will be cleared. Your custom cards and settings remain safe.',
      deleteConfirm: 'Delete Game',
      cancel: 'Cancel',
      rulesBtn: 'Rules',
      boxBtn: 'Card Box',

      // Setup wizard
      stepOf: (cur, tot) => `Step ${cur} of ${tot}`,
      teamsTitle: 'Teams',
      teamsHint: 'Up to 3 players per team recommended. For 7+ players, pick 3 or 4 teams.',
      back: 'Back',
      nextMode: 'Next: Mode',
      modeTitle: 'Game Mode',
      classicTitle: 'Classic Game',
      classicDesc: 'One fast 20-card match. Closest total to 21 without busting wins.',
      superTitle: 'Super Blind Jack',
      superDesc: 'First-to-3 points series. Exact 21 awards +2 points or instant victory.',
      exact21Label: 'Exact 21 bonus:',
      exact21Two: '+2 pts',
      exact21Instant: 'Instant win',
      setupSummary: (cnt, rem) => `${cnt} teams · ${rem} fresh cards in box`,
      startParty: 'Start Match',

      // Gameplay
      roundDeck: (r, left) => `Round ${r} · ${left} left`,
      secretTitle: 'Secret Peek',
      cardsTaken: (n) => `Cards: ${n}`,
      teamGuessTag: (n) => `Guessed: ${n}`,
      tracksBtn: 'Tracks',
      cardHintQ: 'Answer is a whole number from 0 to 10',
      cardHintHidden: 'Hidden from active team',
      realAnswerCaption: 'Exact Answer',
      guessPrompt: "Team's estimate:",
      nowEst: (n) => `Now ~${n}`,
      avg5: 'avg 5',
      takeBtn: 'Take Card',
      stopShort: 'Stop',
      stopLockedToast: 'You can stop starting from Round 3 (after 2 cards)',
      passToOpponents: (opp, act) =>
        `Pass device to <strong>${escapeHtml(opp)}</strong>. <strong>${escapeHtml(act)}</strong> must not look!`,
      holdPeek: 'Press & hold to peek',
      releaseHide: 'Visible — release to hide',
      peekDone: 'Opponents have seen the answer',
      releaseHint: 'Release finger to flip back',
      lockShow: 'Show without holding',
      lockHide: 'Hide',
      hidePass: 'Hide & Pass Turn',

      // Tracks modal
      tracksTitle: 'Team Tracks (1–21)',
      activeDot: 'Turn',
      stoppedTag: (o) => `Stopped (${formatOrdinal(o, 'en')})`,
      seriesTag: (s) => `Series ${s}/3`,
      estLine: (v) => `Estimate: ~${v} of 21`,
      bustRisk: 'Bust risk',
      near21: 'Close to 21',
      moveHint: 'Adjust anytime',
      teamCardsTitle: (n) => `Cards: ${n}`,
      noCardsYet: 'No cards taken yet.',
      cardsUpNote: 'Cards rest question-side up. Real values open in the finale!',
      cardRound: (i, r) => `Card #${i} · Round ${r}`,
      estShort: 'Guess',

      // Finale
      revealHeader: 'Final Reveal',
      stoppedEst: (o, e) => `Stopped ${formatStoppedOrd(o, 'en')} · Est. ~${e}`,
      bustLabel: 'BUST (>21)',
      exact21Sum: 'EXACT 21!',
      finalSum: 'Final total',
      openedOf: (a, b) => `Opened ${a} of ${b}`,
      tapFlip: 'Flip',
      factLink: 'Fact ›',
      guessedShort: (v) => `Est. ${v}`,
      openNextCard: 'Flip Card',
      openTeamBtn: 'Reveal Team',
      openAllBtn: 'Reveal All',
      toVerdictBtn: 'See Results',
      factModalTitle: 'Card Details',
      noFactText: 'No extra note for this card.',

      // Verdict
      bustBadge: 'Game Over · Bust',
      exact21Badge: 'Exact 21 · Blind Jack!',
      seriesResults: (n) => `Game #${n} Results`,
      classicResults: 'Match Results',
      allLostTitle: 'Everyone busted!',
      tieTitle: (names) => `Tie: ${names}`,
      tieJoin: ' & ',
      winTitle: (n) => `Winner: ${n}`,
      allLostDesc: 'Every team exceeded 21 — no winners this round.',
      tieDesc: 'Teams tied with the closest score not over 21!',
      winDesc: 'Closest real total to 21 without busting.',
      seriesTie: 'Series tied — tiebreaker game!',
      seriesChamp: (n) => `Series Champion: ${n}!`,
      verdictSub: (est, cnt) => `Est. ~${est} · cards: ${cnt}`,
      newSeries: 'Start New Series',
      nextSeries: 'Next Series Game',
      playAgain: 'Play Again',
      reviewCards: 'Cards & Facts',
      toHome: 'Home',

      // Exit modal
      exitGameTitle: 'Exit to Home?',
      exitGameDesc: 'You can save your current match to resume later, or end and delete it.',
      saveAndHome: 'Save & Go Home',
      finishAndDelete: 'End & Delete Match',
      stayInGame: 'Stay in Game',
      exitSetupTitle: 'Return to Home?',
      exitSetupDesc: 'You will go back to the main screen.',
      homeLogoTitle: 'Blind Jack',
      homeLogoDesc: 'Offline tabletop companion with a complete 391-card bilingual deck.',
      openSettings: 'Open Settings',
      close: 'Close',

      // Settings modal
      settingsTitle: 'Settings',
      grpGameplay: 'Gameplay',
      setSound: 'Sound Effects',
      setSoundDesc: 'Card flips, keypad clicks, and victory chimes',
      setHaptics: 'Haptic Feedback',
      setHapticsDesc: 'Subtle vibration on taps and card reveals',
      setTheme: 'Appearance',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeAuto: 'Auto',

      grpScreen: 'Display & Protection',
      setWakeLock: 'Keep Screen Always On',
      setWakeLockDescOn: 'Prevents display sleep while the app is open',
      setWakeLockDescUnsupported: 'Wake Lock is not supported in this browser',
      setReloadGuard: 'Reload Protection',
      setReloadGuardDesc: 'Warns before accidental refresh + auto-saves every turn',

      grpPwa: 'Offline & Installation',
      pwaInstalledTitle: 'App Installed',
      pwaInstalledDesc: 'Running fullscreen and completely offline.',
      pwaInstallTitle: 'Install to Device',
      pwaInstallDesc: 'Add to Home Screen for fullscreen offline play.',
      pwaInstallBtn: 'Install App',
      pwaGuideBtn: 'How to Install',
      reinstallTitle: 'Reinstall & Preserve Saves',
      reinstallDesc:
        'Refreshes app files and offline cache for this app only. Active games, custom cards, and sibling GitHub Pages apps remain untouched.',
      reinstallBtn: 'Reinstall App',
      reinstallingBtn: 'Reinstalling...',
      grpRef: 'Reference & Deck',

      // Install guide
      installGuideTitle: 'Install on Your Device',
      iosStep1: 'Tap the <strong>Share</strong> button in Safari toolbar (square with up arrow).',
      iosStep2: 'Scroll down and tap <strong>Add to Home Screen</strong>.',
      iosStep3: 'Tap <strong>Add</strong> — Blind Jack launches fullscreen and works completely offline!',
      otherStep1: 'Open your browser menu (three dots or install icon in the address bar).',
      otherStep2: 'Select <strong>Install App</strong> or <strong>Add to Home Screen</strong>.',
      otherStep3: 'Launch directly from your home screen anytime, even without internet.',
      gotIt: 'Got it',

      // Reference modal
      modalRefTitle: 'Rules & Card Box',
      tabRules: 'Rules',
      tabStats: 'Stats',
      tabBox: (n) => `Box (${n})`,
      rulesHtml: `
        <div class="rules-prose">
          <h3>Goal</h3>
          <p>Every card asks a trivia question whose answer is a whole number from <strong>0 to 10</strong>. Reach a real sum as close to <strong>21 as possible without going over!</strong></p>
          <h3>Turn Flow</h3>
          <ol>
            <li>Deal <strong>20 random cards</strong> from the box and split into 2–4 teams.</li>
            <li>The active team reads the question aloud and picks their estimate (0–10), advancing their 1–21 track token.</li>
            <li>Pass the phone to <strong>opponents only</strong>: they hold to peek at the real answer while the active team looks away.</li>
            <li>The card stays question-up and play moves to the next team.</li>
          </ol>
          <h3>From Round 3 Onward</h3>
          <p>Starting in <strong>Round 3</strong> (after 2 cards), a team can tap <strong>Stop</strong> to skip the card — the same question remains for the next active team.</p>
          <h3>Final Reveal & Super Mode</h3>
          <p>Teams flip cards in stop order. Closest to 21 without busting wins. First-to-3 series: bust = 0, win &lt;21 = 1 pt, exact 21 = 2 pts or instant win.</p>
        </div>
      `,
      statsTitle: '391-Card Balance',
      statsSub: 'Symmetric 0–10 distribution',
      avgLbl: 'Average',
      cardsWord: (n) => `${n}`,
      statsFoot: '17 each (0, 10) · 32 each (1, 9) · 37 each (2, 8) · 43 each (3, 7) · 44 each (4, 6) · 45 (5).',
      boxRemLbl: 'Fresh cards in box',
      boxRemNote: 'Played cards rotate to the back so future matches stay fresh.',
      reshuffleBtn: 'Reshuffle',
      addTitle: 'Add Custom Card',
      qLbl: 'Question (answer 0–10)',
      qPlaceholder: 'e.g., How many strings does a ukulele have?',
      aLbl: 'Exact answer:',
      fLbl: 'Short note (optional)',
      fPlaceholder: 'Shown during final reveal',
      qErr: 'Enter a full question (at least 6 characters).',
      addBtn: 'Add to Box',
      yourCards: (n) => `Custom Cards (${n})`,
      customHidden: 'Answer hidden · Custom card',

      // Toasts
      toastReshuffled: 'All 391 cards played — box freshly reshuffled!',
      toastExhausted: 'All 20 cards played — moving to final reveal!',
      toastStopped: (n) => `${n} stopped — question stays on the table!`,
      toastReturned: 'All cards returned to the box!',
      toastAdded: 'Custom card added!',
      toastRestored: 'Match restored after reload',
      toastReinstalled: 'App updated — all progress preserved!',
      toastSavedExit: 'Match saved — tap Continue on Home anytime',
      toastDeletedSave: 'Saved match deleted',
      toastOfflineReinstall: 'Internet required to reinstall — offline cache kept.',
    },
  };

  // =========================================================================
  // 3. INLINE SVG ICONS (Zero external icon dependencies)
  // =========================================================================
  const ICON = {
    settings:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    play: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    trash:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    box: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    back: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    next: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    close:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    sliders:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    hand: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
    layers:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    dl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    refresh:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>',
    wifiOff:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/></svg>',
    check:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  // =========================================================================
  // 4. WEB AUDIO SYNTHESIZER & HAPTIC FEEDBACK ENGINE
  // =========================================================================
  let audioCtx = null;
  function getAudio() {
    if (!state.soundEnabled) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    return audioCtx;
  }

  function playTone(freqs, type, dur, vol, step) {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    freqs.forEach(function (f, i) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now + i * step);
      gain.gain.setValueAtTime(vol, now + i * step);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * step + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * step);
      osc.stop(now + i * step + dur + 0.02);
    });
  }

  function vibrate(pattern) {
    if (!state.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  const feedback = {
    tap: function () {
      playTone([500], 'triangle', 0.04, 0.06, 0);
      vibrate(10);
    },
    flip: function () {
      playTone([340, 540], 'sine', 0.065, 0.075, 0.03);
      vibrate([12, 22, 12]);
    },
    stop: function () {
      playTone([392, 330], 'sine', 0.15, 0.085, 0.07);
      vibrate([22, 36, 22]);
    },
    reveal: function (high) {
      playTone([high ? 587 : 440, high ? 784 : 554], 'triangle', 0.14, 0.09, 0.05);
      vibrate(high ? [18, 28, 22] : 16);
    },
    bust: function () {
      playTone([220, 196, 155], 'sawtooth', 0.19, 0.05, 0.1);
      vibrate([45, 30, 45, 30, 65]);
    },
    win: function () {
      playTone([523, 659, 784, 1046], 'triangle', 0.24, 0.1, 0.075);
      vibrate([20, 35, 20, 35, 55]);
    },
    toggle: function () {
      playTone([440], 'sine', 0.035, 0.05, 0);
      vibrate(14);
    },
  };

  // =========================================================================
  // 5. STATE INITIALIZATION & RELOAD / REINSTALL RECOVERY
  // =========================================================================
  const savedLang = safeGet(KEYS.LANG, 'ru');
  const initialLang = savedLang === 'en' ? 'en' : 'ru';
  const savedTheme = safeGet(KEYS.THEME, 'auto');
  const initialTheme =
    savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'auto' ? savedTheme : 'auto';

  const savedSession = safeGet(KEYS.SESSION, null);
  const hasSaved = isValidSessionObj(savedSession);
  const wasReinstalled = sessionFlagGet(REINSTALLED_KEY) === '1';
  const wasActiveTab = sessionFlagGet(TAB_ACTIVE_KEY) === '1';
  if (wasReinstalled) sessionFlagRemove(REINSTALLED_KEY);

  // Restore directly into gameplay ONLY when reloading/reinstalling from an active match tab;
  // Opening fresh (or reinstalling from Home) lands on Home with the Continue + Delete card!
  const shouldAutoResume = hasSaved && wasActiveTab;
  const initialScreen = shouldAutoResume ? savedSession.screen : 'home';

  let initialToast = null;
  if (wasReinstalled) {
    initialToast = I18N[initialLang].toastReinstalled;
  } else if (shouldAutoResume) {
    initialToast = I18N[initialLang].toastRestored;
  }

  const state = {
    lang: initialLang,
    theme: initialTheme,
    soundEnabled: safeGet(KEYS.SOUND, true) !== false,
    hapticsEnabled: safeGet(KEYS.HAPTICS, true) !== false,
    wakeLockEnabled: safeGet(KEYS.WAKELOCK, true) !== false,
    reloadGuardEnabled: safeGet(KEYS.RELOAD_GUARD, true) !== false,
    usedCardIds: Array.isArray(safeGet(KEYS.USED, [])) ? safeGet(KEYS.USED, []) : [],
    customCards: Array.isArray(safeGet(KEYS.CUSTOM, [])) ? safeGet(KEYS.CUSTOM, []) : [],

    // Setup config
    teamCount: hasSaved ? savedSession.teamCount : 2,
    teamNames: hasSaved ? savedSession.teamNames.slice() : DEFAULT_NAMES[initialLang].slice(),
    mode: hasSaved ? savedSession.mode : 'classic',
    exact21Rule: hasSaved ? savedSession.exact21Rule : 'two_points',

    // Active screen & game state
    screen: initialScreen, // 'home' | 'setup_teams' | 'setup_mode' | 'playing' | 'finale' | 'verdict'
    navAnim: 'fade', // 'forward' | 'back' | 'fade' | 'none'
    teams: hasSaved ? savedSession.teams : [],
    gameDeck: hasSaved ? savedSession.gameDeck : [],
    currentCardIndex: hasSaved ? savedSession.currentCardIndex : 0,
    activeTeamIndex: hasSaved ? savedSession.activeTeamIndex : 0,
    roundNumber: hasSaved ? savedSession.roundNumber : 1,
    turnStage: hasSaved ? savedSession.turnStage : 'question',
    pendingGuess: hasSaved ? savedSession.pendingGuess : null,
    seriesRoundNumber: hasSaved ? savedSession.seriesRoundNumber : 1,
    outcome: hasSaved ? savedSession.outcome : null,

    // Ephemeral UI state
    hasSavedSession: hasSaved,
    lastDealtCardKey: '',
    finaleFocusTeamId: null,
    peekLocked: false,
    hasPeeked: false,
    modal: null, // 'exit' | 'delete_save' | 'settings' | 'tracks' | 'inspect' | 'rules' | 'stats' | 'box' | 'fact' | 'install_guide' | null
    inspectTeamId: null,
    factContext: null, // { teamId, idx }
    customAnswer: 5,
    customError: '',
    toast: initialToast,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    deferredPrompt: null,
    isInstalled:
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true,
    isIOS: /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()),
    isReinstalling: false,
    skipBeforeUnload: false,
  };

  // =========================================================================
  // 6. THEME APPLICATION, ALWAYS-ON WAKE LOCK & RELOAD PROTECTION
  // =========================================================================
  const darkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme() {
    const resolved =
      state.theme === 'dark' || (state.theme === 'auto' && darkMedia && darkMedia.matches)
        ? 'dark'
        : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#071611' : '#F4EFE4');
    }
  }

  if (darkMedia && typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', function () {
      if (state.theme === 'auto') applyTheme();
    });
  }
  applyTheme();

  // Wake Lock ("Keep screen always on" controlled from Settings)
  let screenWakeLock = null;
  let wakeLockPending = false;
  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  async function releaseWakeLock() {
    const lock = screenWakeLock;
    screenWakeLock = null;
    if (lock) {
      try {
        await lock.release();
      } catch (_) {}
    }
  }

  async function syncWakeLock() {
    if (!state.wakeLockEnabled || document.visibilityState !== 'visible') {
      await releaseWakeLock();
      return;
    }
    if (!wakeLockSupported || screenWakeLock || wakeLockPending) return;
    wakeLockPending = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!state.wakeLockEnabled || document.visibilityState !== 'visible') {
        await lock.release().catch(function () {});
        return;
      }
      screenWakeLock = lock;
      lock.addEventListener('release', function () {
        if (screenWakeLock === lock) {
          screenWakeLock = null;
          if (state.wakeLockEnabled && document.visibilityState === 'visible') {
            syncWakeLock();
          }
        }
      });
    } catch (_) {
      // Gracefully ignore when browser requires a user gesture or is unsupported
    } finally {
      wakeLockPending = false;
    }
  }

  document.addEventListener('visibilitychange', syncWakeLock);
  // Re-attempt wake lock on first pointer interaction (helps Safari/iOS WebKit)
  window.addEventListener(
    'pointerdown',
    function () {
      if (state.wakeLockEnabled && !screenWakeLock) syncWakeLock();
    },
    { passive: true }
  );

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    state.toast = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      state.toast = null;
      render(false);
    }, 3000);
  }

  if (state.toast) {
    toastTimer = setTimeout(function () {
      state.toast = null;
      render(false);
    }, 3200);
  }

  function isActiveMatchScreen(scr) {
    return scr === 'playing' || scr === 'finale' || scr === 'verdict';
  }

  function persistSession(forceScreen) {
    const targetScreen = forceScreen || state.screen;
    if (isActiveMatchScreen(targetScreen) && state.teams.length > 0 && state.gameDeck.length > 0) {
      safeSet(KEYS.SESSION, {
        screen: targetScreen,
        teamCount: state.teamCount,
        teamNames: state.teamNames,
        mode: state.mode,
        exact21Rule: state.exact21Rule,
        teams: state.teams,
        gameDeck: state.gameDeck,
        currentCardIndex: state.currentCardIndex,
        activeTeamIndex: state.activeTeamIndex,
        roundNumber: state.roundNumber,
        turnStage: state.turnStage,
        pendingGuess: state.pendingGuess,
        seriesRoundNumber: state.seriesRoundNumber,
        outcome: state.outcome,
      });
      state.hasSavedSession = true;
      if (isActiveMatchScreen(state.screen)) {
        sessionFlagSet(TAB_ACTIVE_KEY, '1');
      }
    }
  }

  function clearSavedSession() {
    safeRemove(KEYS.SESSION);
    sessionFlagRemove(TAB_ACTIVE_KEY);
    state.hasSavedSession = false;
    state.teams = [];
    state.gameDeck = [];
    state.outcome = null;
    state.pendingGuess = null;
    state.finaleFocusTeamId = null;
  }

  function navigateTo(nextScreen, anim) {
    state.screen = nextScreen;
    state.navAnim = anim || 'fade';
    if (isActiveMatchScreen(nextScreen)) {
      sessionFlagSet(TAB_ACTIVE_KEY, '1');
    } else {
      sessionFlagRemove(TAB_ACTIVE_KEY);
    }
  }

  // Accidental reload guard
  window.addEventListener('beforeunload', function (e) {
    if (state.skipBeforeUnload || !state.reloadGuardEnabled) return;
    if (state.screen === 'playing' || state.screen === 'finale') {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Connectivity & PWA install listeners
  window.addEventListener('online', function () {
    state.isOnline = true;
    render(false);
  });
  window.addEventListener('offline', function () {
    state.isOnline = false;
    render(false);
  });
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    state.deferredPrompt = e;
    render(false);
  });
  window.addEventListener('appinstalled', function () {
    state.isInstalled = true;
    state.deferredPrompt = null;
    render(false);
  });

  // Strictly scoped Service Worker registration (./ scope — safe for GitHub Pages!)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .catch(function () {});
    });
  }

  // =========================================================================
  // 7. GAME ENGINE LOGIC
  // =========================================================================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function getAllBoxCards() {
    return DATA.OFFICIAL_DECK.concat(state.customCards);
  }

  function getRemainingCount() {
    const used = new Set(state.usedCardIds);
    return getAllBoxCards().filter((c) => !used.has(c.id)).length;
  }

  function drawDeck20() {
    const all = getAllBoxCards();
    const used = new Set(state.usedCardIds);
    const fresh = shuffle(all.filter((c) => !used.has(c.id)));
    if (fresh.length >= 20) return fresh.slice(0, 20);
    const played = shuffle(all.filter((c) => used.has(c.id)));
    state.usedCardIds = [];
    safeSet(KEYS.USED, []);
    showToast(I18N[state.lang].toastReshuffled);
    return fresh.concat(played).slice(0, 20);
  }

  function startNewParty(preserveSeries) {
    state.gameDeck = drawDeck20();
    const nextTeams = [];
    for (let i = 0; i < state.teamCount; i++) {
      const prev = preserveSeries ? state.teams[i] : null;
      const name = (state.teamNames[i] || '').trim() || DEFAULT_NAMES[state.lang][i];
      nextTeams.push({
        id: 'team-' + (i + 1),
        name: name,
        color: TEAM_THEMES[i],
        cards: [],
        estimatedSum: 0,
        stopped: false,
        stopOrder: null,
        seriesScore: prev ? prev.seriesScore : 0,
      });
    }
    state.teams = nextTeams;
    state.currentCardIndex = 0;
    state.activeTeamIndex = 0;
    state.roundNumber = 1;
    state.turnStage = 'question';
    state.pendingGuess = null;
    state.outcome = null;
    state.peekLocked = false;
    state.hasPeeked = false;
    state.finaleFocusTeamId = null;
    state.lastDealtCardKey = '';
    state.seriesRoundNumber = preserveSeries ? state.seriesRoundNumber + 1 : 1;
    navigateTo('playing', 'forward');
    feedback.flip();
    persistSession();
    render(true);
  }

  function resumeSavedGame() {
    const saved = safeGet(KEYS.SESSION, null);
    if (!isValidSessionObj(saved)) {
      clearSavedSession();
      render(false);
      return;
    }
    state.teamCount = saved.teamCount;
    state.teamNames = saved.teamNames.slice();
    state.mode = saved.mode;
    state.exact21Rule = saved.exact21Rule;
    state.teams = saved.teams;
    state.gameDeck = saved.gameDeck;
    state.currentCardIndex = saved.currentCardIndex;
    state.activeTeamIndex = saved.activeTeamIndex;
    state.roundNumber = saved.roundNumber;
    state.turnStage = saved.turnStage;
    state.pendingGuess = saved.pendingGuess;
    state.seriesRoundNumber = saved.seriesRoundNumber;
    state.outcome = saved.outcome;
    state.peekLocked = false;
    state.hasPeeked = false;
    state.finaleFocusTeamId = null;
    navigateTo(saved.screen, 'forward');
    feedback.flip();
    render(true);
  }

  function findNextActive(fromIdx) {
    const n = state.teams.length;
    for (let off = 1; off <= n; off++) {
      const idx = (fromIdx + off) % n;
      if (!state.teams[idx].stopped) return idx;
    }
    return -1;
  }

  function getOrderedFinaleTeams() {
    return state.teams.slice().sort((a, b) => (a.stopOrder || 99) - (b.stopOrder || 99));
  }

  function getCurrentRevealTeamId() {
    const ordered = getOrderedFinaleTeams();
    const first = ordered.find((tm) => tm.cards.some((c) => !c.revealed));
    return first ? first.id : ordered[0] ? ordered[0].id : null;
  }

  function enterFinale() {
    let maxOrd = state.teams.reduce((m, tm) => Math.max(m, tm.stopOrder || 0), 0);
    state.teams.forEach(function (tm) {
      if (!tm.stopOrder) {
        maxOrd += 1;
        tm.stopped = true;
        tm.stopOrder = maxOrd;
      }
    });
    state.outcome = null;
    const ordered = getOrderedFinaleTeams();
    state.finaleFocusTeamId = ordered[0] ? ordered[0].id : null;
    navigateTo('finale', 'forward');
    feedback.stop();
    persistSession();
    render(true);
  }

  function completeHandoff() {
    if (state.pendingGuess === null) return;
    const card = state.gameDeck[state.currentCardIndex];
    if (!card) return;
    if (!state.usedCardIds.includes(card.id)) {
      state.usedCardIds.push(card.id);
      safeSet(KEYS.USED, state.usedCardIds);
    }
    const active = state.teams[state.activeTeamIndex];
    active.estimatedSum += state.pendingGuess;
    active.cards.push({
      card: card,
      guessedValue: state.pendingGuess,
      roundTaken: state.roundNumber,
      revealed: false,
    });

    const nextCardIdx = state.currentCardIndex + 1;
    const nextTeamIdx = findNextActive(state.activeTeamIndex);
    state.pendingGuess = null;
    state.turnStage = 'question';
    state.peekLocked = false;
    state.hasPeeked = false;

    if (nextTeamIdx === -1 || nextCardIdx >= state.gameDeck.length) {
      if (nextCardIdx >= state.gameDeck.length) {
        showToast(I18N[state.lang].toastExhausted);
      }
      enterFinale();
      return;
    }

    if (nextTeamIdx <= state.activeTeamIndex) {
      state.roundNumber += 1;
    }
    state.currentCardIndex = nextCardIdx;
    state.activeTeamIndex = nextTeamIdx;
    state.navAnim = 'none';
    feedback.flip();
    persistSession();
    render(false);
  }

  function stopActiveTeam() {
    const active = state.teams[state.activeTeamIndex];
    const maxOrd = state.teams.reduce((m, tm) => Math.max(m, tm.stopOrder || 0), 0);
    active.stopped = true;
    active.stopOrder = maxOrd + 1;
    state.pendingGuess = null;
    state.turnStage = 'question';
    state.peekLocked = false;
    state.hasPeeked = false;

    const nextTeamIdx = findNextActive(state.activeTeamIndex);
    if (nextTeamIdx === -1) {
      enterFinale();
      return;
    }

    if (nextTeamIdx <= state.activeTeamIndex) {
      state.roundNumber += 1;
    }
    state.activeTeamIndex = nextTeamIdx;
    state.navAnim = 'none';
    feedback.stop();
    showToast(I18N[state.lang].toastStopped(active.name));
    persistSession();
    render(false);
  }

  function checkOutcomeIfDone() {
    const allDone = state.teams.every((tm) => tm.cards.every((c) => c.revealed));
    if (!allDone || state.outcome) return false;

    const scores = state.teams.map((tm) => ({
      id: tm.id,
      sum: tm.cards.reduce((s, c) => s + c.card.answer, 0),
    }));
    const valid = scores.filter((s) => s.sum <= 21);
    const exact21Ids = valid.filter((s) => s.sum === 21).map((s) => s.id);

    let winnerIds = [];
    let allBusted = false;
    let isTie = false;

    if (valid.length === 0) {
      allBusted = true;
      feedback.bust();
    } else {
      const best = Math.max.apply(
        null,
        valid.map((s) => s.sum)
      );
      winnerIds = valid.filter((s) => s.sum === best).map((s) => s.id);
      isTie = winnerIds.length > 1;
      feedback.win();
    }

    let seriesWinnerIds = [];
    if (state.mode === 'super') {
      state.teams.forEach(function (tm) {
        if (!winnerIds.includes(tm.id)) return;
        const isExact = exact21Ids.includes(tm.id);
        let delta = 1;
        if (isExact) {
          delta = state.exact21Rule === 'instant_win' ? Math.max(2, 3 - tm.seriesScore) : 2;
        }
        tm.seriesScore += delta;
      });
      const reached3 = state.teams.filter((tm) => tm.seriesScore >= 3);
      if (reached3.length > 0) {
        const top = Math.max.apply(
          null,
          reached3.map((tm) => tm.seriesScore)
        );
        seriesWinnerIds = reached3.filter((tm) => tm.seriesScore === top).map((tm) => tm.id);
      }
    }

    state.outcome = { winnerIds, allBusted, isTie, exact21Ids, seriesWinnerIds };
    return true;
  }

  function toggleLang() {
    feedback.tap();
    const prev = state.lang;
    const next = prev === 'ru' ? 'en' : 'ru';
    state.teamNames = state.teamNames.map((n, i) =>
      n === DEFAULT_NAMES[prev][i] ? DEFAULT_NAMES[next][i] : n
    );
    state.teams.forEach(function (tm, i) {
      if (tm.name === DEFAULT_NAMES[prev][i]) tm.name = DEFAULT_NAMES[next][i];
    });
    state.lang = next;
    safeSet(KEYS.LANG, next);
    if (state.hasSavedSession) {
      const saved = safeGet(KEYS.SESSION, null);
      if (isValidSessionObj(saved)) {
        saved.teamNames = saved.teamNames.map((n, i) =>
          n === DEFAULT_NAMES[prev][i] ? DEFAULT_NAMES[next][i] : n
        );
        saved.teams.forEach(function (tm, i) {
          if (tm.name === DEFAULT_NAMES[prev][i]) tm.name = DEFAULT_NAMES[next][i];
        });
        safeSet(KEYS.SESSION, saved);
      }
    }
    render(false);
  }

  // =========================================================================
  // 8. HTML RENDERERS (Strict Minimal Header + 6 Sequential Zero-Scroll Screens)
  // =========================================================================
  function renderTopbar(t) {
    return `
      <header class="app-topbar">
        <div class="topbar-inner">
          <button type="button" class="brand-trigger" data-action="open-modal" data-modal="exit" aria-label="${escapeHtml(t.appTitle)}">
            <img class="brand-emblem" src="./icons/icon.svg" alt="" width="32" height="32" />
            <span class="brand-wordmark">${escapeHtml(t.appTitle)}</span>
          </button>

          <div class="topbar-controls">
            <button type="button" class="lang-toggle-btn" data-action="toggle-lang" aria-label="Language">
              ${state.lang === 'ru' ? 'EN' : 'RU'}
            </button>
            <button type="button" class="header-icon-btn" data-action="open-modal" data-modal="settings" aria-label="${escapeHtml(t.settingsAria)}" title="${escapeHtml(t.settingsAria)}">
              ${ICON.settings}
            </button>
          </div>
        </div>
      </header>
      ${
        !state.isOnline
          ? `<div class="offline-strip" role="status">${ICON.wifiOff}<span>${escapeHtml(t.offlineMsg)}</span></div>`
          : ''
      }
    `;
  }

  function renderHome(t, animClass) {
    const allCount = getAllBoxCards().length;
    const remCount = getRemainingCount();
    const saved = state.hasSavedSession ? safeGet(KEYS.SESSION, null) : null;
    const validSaved = isValidSessionObj(saved);

    let actionsHtml = '';
    if (validSaved) {
      const activeTm = saved.teams[saved.activeTeamIndex] || saved.teams[0];
      const left = Math.max(0, saved.gameDeck.length - saved.currentCardIndex);
      actionsHtml = `
        <div class="continue-card">
          <button type="button" class="continue-main-btn" data-action="resume-game">
            <span class="continue-play-icon">${ICON.play}</span>
            <span class="continue-text">
              <div class="continue-title">${t.continueGame}</div>
              <div class="continue-sub tabular-nums">${escapeHtml(t.continueMeta(saved.roundNumber, activeTm ? activeTm.name : '', left, saved.screen))}</div>
            </span>
          </button>
          <button type="button" class="continue-delete-btn" data-action="open-modal" data-modal="delete_save" aria-label="${escapeHtml(t.deleteSaveAria)}" title="${escapeHtml(t.deleteSaveAria)}">
            ${ICON.trash}
          </button>
        </div>
        <button type="button" class="btn-secondary" data-action="go-setup-teams">
          ${t.newGame}
        </button>
      `;
    } else {
      actionsHtml = `
        <button type="button" class="btn-primary btn-cta-lg" data-action="go-setup-teams">
          ${ICON.play}
          <span>${t.startGameBtn}</span>
        </button>
      `;
    }

    return `
      <div class="screen ${animClass}">
        <div class="home-layout">
          <div class="home-hero">
            <div class="home-logo-frame">
              <img src="./icons/pwa-512x512.png" alt="${escapeHtml(t.appTitle)}" />
            </div>
            <h1 class="home-title">${escapeHtml(t.appTitle)}</h1>
            <p class="home-tagline">${t.homeTagline}</p>
            <div class="home-meta tabular-nums">${t.homeMeta(remCount, allCount)}</div>
          </div>

          <div class="screen-footer">
            <div class="home-actions">
              ${actionsHtml}
              <div class="home-quick-links">
                <button type="button" class="quick-link-btn" data-action="open-modal" data-modal="rules">
                  ${ICON.book}<span>${t.rulesBtn}</span>
                </button>
                <button type="button" class="quick-link-btn" data-action="open-modal" data-modal="box">
                  ${ICON.box}<span>${t.boxBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSetupTeams(t, animClass) {
    let inputsHtml = '';
    for (let i = 0; i < state.teamCount; i++) {
      inputsHtml += `
        <div class="team-field">
          <span class="team-swatch" style="background:${TEAM_THEMES[i].hex}"></span>
          <input class="team-input" type="text" maxlength="24" data-team-input="${i}"
            value="${escapeHtml(state.teamNames[i] || '')}"
            placeholder="${escapeHtml(DEFAULT_NAMES[state.lang][i])}" />
        </div>
      `;
    }

    return `
      <div class="screen ${animClass}">
        <div class="wizard-wrap">
          <div class="wizard-head">
            <div class="step-kicker">
              <span>${t.stepOf(1, 2)}</span>
              <div class="step-progress" aria-hidden="true">
                <span class="step-bar active"></span>
                <span class="step-bar"></span>
              </div>
            </div>
            <div class="wizard-title-row">
              <h1 class="wizard-title">${t.teamsTitle}</h1>
              <div class="segmented" role="group" aria-label="${escapeHtml(t.teamsTitle)}">
                ${[2, 3, 4]
                  .map(
                    (c) =>
                      `<button type="button" class="seg-btn tabular-nums ${state.teamCount === c ? 'active' : ''}" data-action="set-team-count" data-val="${c}">${c}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="screen-body">
            <div class="teams-list">${inputsHtml}</div>
            <p class="wizard-hint">${t.teamsHint}</p>
          </div>

          <div class="screen-footer">
            <div class="footer-row">
              <button type="button" class="btn-secondary btn-back" data-action="go-home-back">
                ${ICON.back}<span>${t.back}</span>
              </button>
              <button type="button" class="btn-primary" data-action="go-setup-mode">
                <span>${t.nextMode}</span>${ICON.next}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSetupMode(t, animClass) {
    const remCount = getRemainingCount();
    return `
      <div class="screen ${animClass}">
        <div class="wizard-wrap">
          <div class="wizard-head">
            <div class="step-kicker">
              <span>${t.stepOf(2, 2)}</span>
              <div class="step-progress" aria-hidden="true">
                <span class="step-bar active"></span>
                <span class="step-bar active"></span>
              </div>
            </div>
            <div class="wizard-title-row">
              <h1 class="wizard-title">${t.modeTitle}</h1>
            </div>
          </div>

          <div class="screen-body">
            <div class="mode-stack">
              <button type="button" class="mode-option ${state.mode === 'classic' ? 'active' : ''}" data-action="set-mode" data-val="classic">
                <div>
                  <div class="mode-option-title">${t.classicTitle}</div>
                  <p class="mode-option-desc">${t.classicDesc}</p>
                </div>
                <span class="mode-radio" aria-hidden="true"></span>
              </button>

              <button type="button" class="mode-option ${state.mode === 'super' ? 'active' : ''}" data-action="set-mode" data-val="super">
                <div>
                  <div class="mode-option-title">${t.superTitle}</div>
                  <p class="mode-option-desc">${t.superDesc}</p>
                </div>
                <span class="mode-radio" aria-hidden="true"></span>
              </button>
            </div>

            ${
              state.mode === 'super'
                ? `<div class="rule-subpanel">
                    <span class="rule-subpanel-lbl">${t.exact21Label}</span>
                    <div class="segmented">
                      <button type="button" class="seg-btn ${state.exact21Rule === 'two_points' ? 'active' : ''}" data-action="set-21-rule" data-val="two_points">${t.exact21Two}</button>
                      <button type="button" class="seg-btn ${state.exact21Rule === 'instant_win' ? 'active' : ''}" data-action="set-21-rule" data-val="instant_win">${t.exact21Instant}</button>
                    </div>
                  </div>`
                : ''
            }

            <div class="setup-summary-line tabular-nums">${t.setupSummary(state.teamCount, remCount)}</div>
          </div>

          <div class="screen-footer">
            <div class="footer-row">
              <button type="button" class="btn-secondary btn-back" data-action="go-setup-teams-back">
                ${ICON.back}<span>${t.back}</span>
              </button>
              <button type="button" class="btn-primary btn-cta-lg" data-action="start-game">
                ${ICON.play}<span>${t.startParty}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTracksListHtml(t) {
    return state.teams
      .map(function (tm, idx) {
        const isActive = idx === state.activeTeamIndex && !tm.stopped;
        const pct = (Math.max(0, Math.min(21, tm.estimatedSum)) / 21) * 100;
        const over = tm.estimatedSum > 21;
        const near = tm.estimatedSum >= 18 && tm.estimatedSum <= 21;
        const barCol = over ? '#D93848' : tm.color.hex;
        const statusHtml = over
          ? `<span class="over">${t.bustRisk}</span>`
          : near
          ? `<span class="near">${t.near21}</span>`
          : `<span>${t.moveHint}</span>`;

        return `
          <div class="track-card ${isActive ? 'active' : ''}">
            <div class="track-head">
              <div class="track-name-group">
                <span class="team-swatch" style="background:${tm.color.hex}"></span>
                <span class="track-name">${escapeHtml(tm.name)}</span>
                ${isActive ? `<span class="track-status-tag">· ${t.activeDot}</span>` : ''}
                ${tm.stopped && tm.stopOrder ? `<span class="track-status-tag" style="color:var(--ink-muted);">· ${t.stoppedTag(tm.stopOrder)}</span>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                ${state.mode === 'super' ? `<span class="tabular-nums" style="font-size:11px;font-weight:700;color:var(--ink-muted);">${t.seriesTag(tm.seriesScore)}</span>` : ''}
                <button type="button" class="track-cards-btn tabular-nums" data-action="inspect-team" data-team="${tm.id}">
                  ${ICON.layers}<span>${tm.cards.length}</span>
                </button>
              </div>
            </div>

            <div class="track-controls">
              <button type="button" class="step-btn" data-action="adj-est" data-team="${tm.id}" data-delta="-1" ${tm.estimatedSum <= 0 ? 'disabled' : ''}>−</button>
              <div class="track-rail-wrap">
                <div class="track-rail">
                  <div class="track-groove">
                    <div class="track-fill" style="width:${pct}%;background:${barCol};"></div>
                  </div>
                  <div class="track-token tabular-nums" style="left:${pct}%;background:${barCol};">${tm.estimatedSum}</div>
                </div>
                <div class="track-marks tabular-nums">
                  <span>0</span><span>5</span><span>10</span><span>15</span><span style="color:var(--danger);">21</span>
                </div>
              </div>
              <button type="button" class="step-btn" data-action="adj-est" data-team="${tm.id}" data-delta="1">+</button>
            </div>

            <div class="track-foot tabular-nums">
              <span>${t.estLine(tm.estimatedSum)}</span>
              ${statusHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderPlaying(t, animClass) {
    const active = state.teams[state.activeTeamIndex];
    const card = state.gameDeck[state.currentCardIndex];
    if (!active || !card) return '';

    const leftCards = Math.max(0, state.gameDeck.length - state.currentCardIndex);
    const opponents = state.teams
      .filter((tm) => tm.id !== active.id)
      .map((tm) => tm.name)
      .join(', ');
    const canStop = state.roundNumber >= 3 && active.cards.length >= 2;
    const projected =
      state.pendingGuess !== null ? active.estimatedSum + state.pendingGuess : active.estimatedSum;
    const flipped = state.turnStage === 'handoff' && state.peekLocked;
    const estClass = active.estimatedSum > 21 ? 'over' : active.estimatedSum >= 18 ? 'near' : '';

    const dealKey = `${state.currentCardIndex}-${state.activeTeamIndex}-${state.turnStage}`;
    const shouldDeal = state.turnStage === 'question' && state.lastDealtCardKey !== dealKey;
    state.lastDealtCardKey = dealKey;

    const qText = cardQ(card, state.lang);
    const isLongQ = qText.length > 88;

    let bottomControls = '';
    if (state.turnStage === 'question') {
      const projClass = projected > 21 ? 'over' : projected >= 18 ? 'near' : '';
      const projText =
        state.pendingGuess !== null
          ? `${active.estimatedSum} + ${state.pendingGuess} = <strong class="${projClass}">~${projected}</strong>`
          : t.nowEst(active.estimatedSum);

      const keysHtml = Array.from({ length: 11 }, (_, n) => {
        const sel = state.pendingGuess === n;
        return `<button type="button" class="key-num tabular-nums ${sel ? 'selected' : ''}" style="${sel ? 'background:' + active.color.hex : ''}" data-action="pick-guess" data-val="${n}">${n}</button>`;
      }).join('');

      bottomControls = `
        <div class="guess-deck">
          <div class="guess-header tabular-nums">
            <span>${t.guessPrompt}</span>
            <span class="guess-projection">${projText}</span>
          </div>
          <div class="guess-keypad">
            ${keysHtml}
            <div class="key-avg-cell">${t.avg5}</div>
          </div>
        </div>
        <div class="screen-footer">
          <div class="play-actions-row">
            <button type="button" class="btn-stop-action ${canStop ? '' : 'locked'}" data-action="${canStop ? 'stop-team' : 'stop-locked-hint'}">
              ${ICON.lock}<span>${t.stopShort}</span>
            </button>
            <button type="button" class="btn-primary" data-action="confirm-take" ${state.pendingGuess === null ? 'disabled' : ''}>
              <span>${t.takeBtn}</span>${ICON.next}
            </button>
          </div>
        </div>
      `;
    } else {
      bottomControls = `
        <div class="screen-footer" style="padding-top:12px;">
          <button type="button" id="hold-peek-btn" class="peek-hold-btn ${state.peekLocked ? 'peeking' : ''}">
            ${state.peekLocked ? ICON.eye : ICON.hand}
            <span id="hold-peek-label">${state.peekLocked ? t.releaseHide : t.holdPeek}</span>
          </button>
          <button type="button" id="complete-handoff-btn" class="btn-primary" data-action="complete-handoff" ${state.hasPeeked ? '' : 'disabled'}>
            ${t.hidePass}
          </button>
        </div>
      `;
    }

    return `
      <div class="screen ${animClass}">
        <div class="play-layout">
          <div class="play-main-col">
            <div class="turn-strip">
              <div class="turn-identity">
                <div class="turn-team-row">
                  <span class="team-swatch" style="background:${active.color.hex}"></span>
                  <span class="turn-team-name">${state.turnStage === 'question' ? escapeHtml(active.name) : t.secretTitle}</span>
                </div>
                <div class="turn-meta-line tabular-nums">
                  ${t.roundDeck(state.roundNumber, leftCards)} · ${state.turnStage === 'question' ? t.cardsTaken(active.cards.length) : t.teamGuessTag(state.pendingGuess)}
                </div>
              </div>
              <button type="button" class="tracks-trigger-btn mobile-only-tracks" data-action="open-modal" data-modal="tracks">
                ${ICON.sliders}
                <span>${t.tracksBtn}</span>
                <span class="tracks-trigger-est tabular-nums ${estClass}">~${active.estimatedSum}</span>
              </button>
            </div>

            ${
              state.turnStage === 'handoff'
                ? `<div class="handoff-banner">${t.passToOpponents(opponents, active.name)}</div>`
                : ''
            }

            <div class="card-arena">
              <div class="card-perspective ${shouldDeal ? 'card-deal-in' : ''}">
                <div class="card-inner ${flipped ? 'is-flipped' : ''}" id="active-card-inner">
                  <div class="card-face card-front">
                    <div class="card-corner-top">
                      <span>◆ 0–10</span>
                      <span>?</span>
                      <span>21 ◆</span>
                    </div>
                    <div class="card-question-text ${isLongQ ? 'long' : ''}">${escapeHtml(qText)}</div>
                    <div class="card-corner-foot">${state.turnStage === 'question' ? t.cardHintQ : t.cardHintHidden}</div>
                  </div>
                  <div class="card-face card-back">
                    <div class="card-sunburst">
                      <span class="card-answer-caption">${t.realAnswerCaption}</span>
                      <span class="card-answer-num tabular-nums">${formatNum(card.answer)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            ${bottomControls}
          </div>

          <aside class="play-desktop-tracks">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <h2 class="wizard-title" style="font-size:20px;">${t.tracksTitle}</h2>
            </div>
            <div class="play-desktop-tracks-scroll">
              <div class="track-list">${renderTracksListHtml(t)}</div>
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  function renderFinale(t, animClass) {
    const ordered = getOrderedFinaleTeams();
    const allRevealed = state.teams.every((tm) => tm.cards.every((c) => c.revealed));
    let focusTm = ordered.find((tm) => tm.id === state.finaleFocusTeamId) || ordered[0];
    if (!focusTm) return '';
    state.finaleFocusTeamId = focusTm.id;

    const tabsHtml = ordered
      .map(function (tm) {
        const rev = tm.cards.filter((c) => c.revealed);
        const sum = rev.reduce((s, c) => s + c.card.answer, 0);
        const bust = sum > 21;
        const isSel = tm.id === focusTm.id;
        return `
          <button type="button" class="finale-tab ${isSel ? 'active' : ''}" data-action="focus-finale-team" data-team="${tm.id}">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <span class="team-swatch" style="width:10px;height:10px;background:${tm.color.hex}"></span>
              <span class="finale-tab-name">${escapeHtml(tm.name)}</span>
            </span>
            <span class="finale-tab-score tabular-nums ${bust ? 'bust' : ''}">${rev.length > 0 ? sum : '?'}</span>
          </button>
        `;
      })
      .join('');

    const revCards = focusTm.cards.filter((c) => c.revealed);
    const sum = revCards.reduce((s, c) => s + c.card.answer, 0);
    const teamDone = focusTm.cards.every((c) => c.revealed);
    const bust = sum > 21;
    const exact21 = teamDone && sum === 21;

    const cardsHtml = focusTm.cards
      .map(function (pl, idx) {
        return `
          <div class="mini-flip-card" data-action="finale-card-tap" data-team="${focusTm.id}" data-idx="${idx}">
            <div class="mini-flip-inner ${pl.revealed ? 'is-flipped' : ''}">
              <div class="mini-face mini-front">
                <div class="mini-front-q">${escapeHtml(cardQ(pl.card, state.lang))}</div>
                <div class="mini-front-foot tabular-nums">
                  <span>${t.guessedShort(pl.guessedValue)}</span>
                  <span>${t.tapFlip} →</span>
                </div>
              </div>
              <div class="mini-face mini-back">
                <div class="mini-back-top">
                  <span class="mini-back-num tabular-nums">${formatNum(pl.card.answer)}</span>
                  <div class="mini-back-guess tabular-nums">
                    <div>${t.guessedShort(pl.guessedValue)}</div>
                    <div style="color:var(--emerald-ink);">${t.factLink}</div>
                  </div>
                </div>
                <div class="mini-back-q">${escapeHtml(cardQ(pl.card, state.lang))}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    let footerButtons = '';
    if (allRevealed) {
      footerButtons = `
        <button type="button" class="btn-primary btn-cta-lg" data-action="go-verdict">
          <span>${t.toVerdictBtn}</span>${ICON.next}
        </button>
      `;
    } else if (!teamDone) {
      footerButtons = `
        <div class="footer-row">
          <button type="button" class="btn-secondary" style="flex:0.85;" data-action="reveal-team" data-team="${focusTm.id}">
            ${t.openTeamBtn}
          </button>
          <button type="button" class="btn-primary" style="flex:1.25;" data-action="flip-next-card" data-team="${focusTm.id}">
            ${ICON.eye}<span>${t.openNextCard}</span>
          </button>
        </div>
      `;
    } else {
      const nextUnrevealed = ordered.find((tm) => tm.cards.some((c) => !c.revealed));
      footerButtons = `
        <div class="footer-row">
          <button type="button" class="btn-secondary" style="flex:0.8;" data-action="reveal-all">
            ${t.openAllBtn}
          </button>
          ${
            nextUnrevealed
              ? `<button type="button" class="btn-primary" style="flex:1.3;" data-action="focus-finale-team" data-team="${nextUnrevealed.id}">
                  <span>${escapeHtml(nextUnrevealed.name)}</span>${ICON.next}
                </button>`
              : ''
          }
        </div>
      `;
    }

    return `
      <div class="screen ${animClass}">
        <div class="finale-wrap">
          <div class="finale-tabs">${tabsHtml}</div>

          <div class="finale-score-hero ${bust ? 'bust' : exact21 ? 'exact21' : ''}">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="team-swatch" style="background:${focusTm.color.hex}"></span>
                <h1 class="finale-team-title">${escapeHtml(focusTm.name)}</h1>
              </div>
              <div class="finale-team-meta tabular-nums">${t.stoppedEst(focusTm.stopOrder || 1, focusTm.estimatedSum)}</div>
            </div>
            <div class="finale-sum-block">
              <div class="finale-sum-num tabular-nums ${bust ? 'bust' : exact21 ? 'exact' : ''}">${sum}</div>
              <div class="finale-sum-status ${bust ? 'bust' : exact21 ? 'exact' : ''}">
                ${bust ? t.bustLabel : exact21 ? t.exact21Sum : teamDone ? t.finalSum : t.openedOf(revCards.length, focusTm.cards.length)}
              </div>
            </div>
          </div>

          <div class="finale-cards-area">${cardsHtml}</div>

          <div class="screen-footer">
            ${footerButtons}
          </div>
        </div>
      </div>
    `;
  }

  function renderConfettiHtml() {
    const colors = ['#F4B53F', '#17785A', '#E06224', '#7C56B5', '#57D1A8', '#FFFFFF'];
    let bits = '';
    for (let i = 0; i < 18; i++) {
      const left = 6 + ((i * 5.2) % 88);
      const delay = (i % 6) * 0.08;
      const dx = ((i % 2 === 0 ? 1 : -1) * (16 + (i % 5) * 12)).toFixed(0);
      const rot = (240 + i * 35).toFixed(0);
      const col = colors[i % colors.length];
      bits += `<span class="confetti-bit" style="left:${left}%;background:${col};animation-delay:${delay}s;--dx:${dx}px;--rot:${rot}deg;"></span>`;
    }
    return `<div class="confetti-layer" aria-hidden="true">${bits}</div>`;
  }

  function renderVerdict(t, animClass) {
    const out = state.outcome;
    if (!out) return renderFinale(t, animClass);

    const winTitleText = out.allBusted
      ? t.allLostTitle
      : out.isTie
      ? t.tieTitle(
          state.teams
            .filter((tm) => out.winnerIds.includes(tm.id))
            .map((tm) => tm.name)
            .join(t.tieJoin)
        )
      : t.winTitle((state.teams.find((tm) => tm.id === out.winnerIds[0]) || {}).name || '');

    const kickerText = out.allBusted
      ? t.bustBadge
      : out.exact21Ids.length > 0
      ? t.exact21Badge
      : state.mode === 'super'
      ? t.seriesResults(state.seriesRoundNumber)
      : t.classicResults;

    const ranked = state.teams.slice().sort(function (a, b) {
      const sa = a.cards.reduce((s, c) => s + c.card.answer, 0);
      const sb = b.cards.reduce((s, c) => s + c.card.answer, 0);
      const va = sa <= 21 ? sa : -sa;
      const vb = sb <= 21 ? sb : -sb;
      return vb - va;
    });

    const boardHtml = ranked
      .map(function (tm) {
        const sum = tm.cards.reduce((s, c) => s + c.card.answer, 0);
        const isWin = out.winnerIds.includes(tm.id);
        const bust = sum > 21;
        const exact = sum === 21;
        return `
          <div class="score-row ${isWin ? 'winner' : bust ? 'bust' : ''}">
            <div class="score-row-left">
              <span class="team-swatch" style="background:${tm.color.hex}"></span>
              <div style="min-width:0;">
                <div class="score-row-name">${escapeHtml(tm.name)}</div>
                <div class="score-row-sub tabular-nums">${t.verdictSub(tm.estimatedSum, tm.cards.length)}${bust ? ' · ' + t.bustLabel : exact ? ' · ' + t.exact21Sum : ''}</div>
              </div>
            </div>
            <div class="score-row-right tabular-nums">
              <div class="score-row-val ${bust ? 'bust' : exact ? 'exact' : ''}">${sum}</div>
              ${state.mode === 'super' ? `<div class="score-row-series">${tm.seriesScore} / 3</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    const hasSeriesWin = state.mode === 'super' && out.seriesWinnerIds.length > 0;
    const isSeriesFinished = hasSeriesWin && out.seriesWinnerIds.length === 1;
    const nextAction = isSeriesFinished ? 'reset-series-play' : 'next-game';
    const nextLabel = isSeriesFinished
      ? t.newSeries
      : state.mode === 'super'
      ? t.nextSeries
      : t.playAgain;

    return `
      <div class="screen ${animClass}">
        <div class="verdict-wrap">
          ${!out.allBusted ? renderConfettiHtml() : ''}
          <div class="verdict-hero">
            <div class="verdict-crest ${out.allBusted ? 'bust' : ''}">
              ${out.allBusted ? '×' : out.exact21Ids.length > 0 ? '21' : '★'}
            </div>
            <div class="verdict-kicker">${kickerText}</div>
            <h1 class="verdict-title">${escapeHtml(winTitleText)}</h1>
            <p class="verdict-desc">${out.allBusted ? t.allLostDesc : out.isTie ? t.tieDesc : t.winDesc}</p>
          </div>

          <div class="verdict-board">
            ${
              hasSeriesWin
                ? `<div class="series-champ-banner">${
                    out.seriesWinnerIds.length > 1
                      ? t.seriesTie
                      : escapeHtml(
                          t.seriesChamp(
                            (state.teams.find((tm) => tm.id === out.seriesWinnerIds[0]) || {}).name || ''
                          )
                        )
                  }</div>`
                : ''
            }
            ${boardHtml}
          </div>

          <div class="screen-footer">
            <button type="button" class="btn-primary btn-cta-lg" data-action="${nextAction}">
              ${ICON.play}<span>${nextLabel}</span>
            </button>
            <div class="footer-row">
              <button type="button" class="btn-secondary" data-action="back-to-finale">${t.reviewCards}</button>
              <button type="button" class="btn-secondary" data-action="finish-to-home">${t.toHome}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 9. MODALS (Exit via Logo, Delete Save, Settings, Tracks, Fact, Rules/Box, Install)
  // =========================================================================
  function renderSwitch(isOn, action, ariaLabel) {
    return `
      <button type="button" class="switch-btn ${isOn ? 'on' : ''}" role="switch" aria-checked="${isOn ? 'true' : 'false'}" aria-label="${escapeHtml(ariaLabel)}" data-action="${action}">
        <span class="switch-thumb"></span>
      </button>
    `;
  }

  function renderModal(t) {
    if (!state.modal) return '';

    // 1. EXIT MODAL (Opened via Logo in Header)
    if (state.modal === 'exit') {
      if (state.screen === 'playing' || state.screen === 'finale') {
        return `
          <div class="modal-backdrop" data-action="close-modal">
            <div class="modal-sheet" data-stop-prop="1">
              <div class="sheet-handle"></div>
              <div class="modal-header">
                <h2 class="modal-title">${t.exitGameTitle}</h2>
                <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
              </div>
              <div class="modal-body">
                <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:var(--ink-muted);">${t.exitGameDesc}</p>
                <div class="modal-actions-stack">
                  <button type="button" class="btn-primary" data-action="save-exit-home">${t.saveAndHome}</button>
                  <button type="button" class="btn-danger-soft" data-action="delete-exit-home">${ICON.trash}<span>${t.finishAndDelete}</span></button>
                  <button type="button" class="btn-secondary" data-action="close-modal">${t.stayInGame}</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }
      if (state.screen === 'setup_teams' || state.screen === 'setup_mode' || state.screen === 'verdict') {
        return `
          <div class="modal-backdrop" data-action="close-modal">
            <div class="modal-sheet" data-stop-prop="1">
              <div class="sheet-handle"></div>
              <div class="modal-header">
                <h2 class="modal-title">${t.exitSetupTitle}</h2>
                <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
              </div>
              <div class="modal-body">
                <p style="margin:0 0 16px;font-size:14px;color:var(--ink-muted);">${t.exitSetupDesc}</p>
                <div class="footer-row">
                  <button type="button" class="btn-secondary" data-action="close-modal">${t.stayInGame}</button>
                  <button type="button" class="btn-primary" data-action="${state.screen === 'verdict' ? 'finish-to-home' : 'go-home-back'}">${t.toHome}</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }
      // On Home screen: Logo opens sleek app menu modal
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="./icons/icon.svg" alt="" width="28" height="28" style="border-radius:7px;" />
                <h2 class="modal-title">${t.homeLogoTitle}</h2>
              </div>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <p style="margin:0 0 16px;font-size:14px;line-height:1.45;color:var(--ink-muted);">${t.homeLogoDesc}</p>
              <div class="modal-actions-stack">
                <button type="button" class="btn-secondary" data-action="open-modal" data-modal="rules">${ICON.book}<span>${t.rulesBtn}</span></button>
                <button type="button" class="btn-secondary" data-action="open-modal" data-modal="box">${ICON.box}<span>${t.boxBtn}</span></button>
                <button type="button" class="btn-secondary" data-action="open-modal" data-modal="settings">${ICON.settings}<span>${t.openSettings}</span></button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 2. DELETE SAVED GAME CONFIRMATION MODAL
    if (state.modal === 'delete_save') {
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <h2 class="modal-title">${t.deleteSaveTitle}</h2>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:var(--ink-muted);">${t.deleteSaveDesc}</p>
              <div class="footer-row">
                <button type="button" class="btn-secondary" data-action="close-modal">${t.cancel}</button>
                <button type="button" class="btn-danger" data-action="confirm-delete-save">${ICON.trash}<span>${t.deleteConfirm}</span></button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 3. ALL-IN-ONE SETTINGS MODAL
    if (state.modal === 'settings') {
      let installSection = '';
      if (state.isInstalled) {
        installSection = `
          <div class="setting-row">
            <div class="setting-info">
              <div class="setting-label">${t.pwaInstalledTitle}</div>
              <div class="setting-desc">${t.pwaInstalledDesc}</div>
            </div>
            <span style="color:var(--emerald-ink);display:inline-flex;">${ICON.check}</span>
          </div>
        `;
      } else if (state.deferredPrompt) {
        installSection = `
          <div class="setting-action-block">
            <div>
              <div class="setting-label">${t.pwaInstallTitle}</div>
              <div class="setting-desc">${t.pwaInstallDesc}</div>
            </div>
            <button type="button" class="btn-primary" style="min-height:44px;" data-action="install-pwa">
              ${ICON.dl}<span>${t.pwaInstallBtn}</span>
            </button>
          </div>
        `;
      } else {
        installSection = `
          <div class="setting-action-block">
            <div>
              <div class="setting-label">${t.pwaInstallTitle}</div>
              <div class="setting-desc">${t.pwaInstallDesc}</div>
            </div>
            <button type="button" class="btn-secondary" style="min-height:44px;" data-action="open-modal" data-modal="install_guide">
              ${ICON.dl}<span>${t.pwaGuideBtn}</span>
            </button>
          </div>
        `;
      }

      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <h2 class="modal-title">${t.settingsTitle}</h2>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <div class="settings-group">
                <div class="settings-group-title">${t.grpGameplay}</div>
                <div class="settings-card">
                  <div class="setting-row">
                    <div class="setting-info">
                      <div class="setting-label">${t.setSound}</div>
                      <div class="setting-desc">${t.setSoundDesc}</div>
                    </div>
                    ${renderSwitch(state.soundEnabled, 'toggle-sound', t.setSound)}
                  </div>
                  <div class="setting-row">
                    <div class="setting-info">
                      <div class="setting-label">${t.setHaptics}</div>
                      <div class="setting-desc">${t.setHapticsDesc}</div>
                    </div>
                    ${renderSwitch(state.hapticsEnabled, 'toggle-haptics', t.setHaptics)}
                  </div>
                  <div class="setting-action-block">
                    <div class="setting-label">${t.setTheme}</div>
                    <div class="segmented full">
                      <button type="button" class="seg-btn ${state.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-val="light">${t.themeLight}</button>
                      <button type="button" class="seg-btn ${state.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-val="dark">${t.themeDark}</button>
                      <button type="button" class="seg-btn ${state.theme === 'auto' ? 'active' : ''}" data-action="set-theme" data-val="auto">${t.themeAuto}</button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="settings-group">
                <div class="settings-group-title">${t.grpScreen}</div>
                <div class="settings-card">
                  <div class="setting-row">
                    <div class="setting-info">
                      <div class="setting-label">${t.setWakeLock}</div>
                      <div class="setting-desc">${wakeLockSupported ? t.setWakeLockDescOn : t.setWakeLockDescUnsupported}</div>
                    </div>
                    ${renderSwitch(state.wakeLockEnabled, 'toggle-wakelock', t.setWakeLock)}
                  </div>
                  <div class="setting-row">
                    <div class="setting-info">
                      <div class="setting-label">${t.setReloadGuard}</div>
                      <div class="setting-desc">${t.setReloadGuardDesc}</div>
                    </div>
                    ${renderSwitch(state.reloadGuardEnabled, 'toggle-reload-guard', t.setReloadGuard)}
                  </div>
                </div>
              </div>

              <div class="settings-group">
                <div class="settings-group-title">${t.grpPwa}</div>
                <div class="settings-card">
                  ${installSection}
                  <div class="setting-action-block">
                    <div>
                      <div class="setting-label">${t.reinstallTitle}</div>
                      <div class="setting-desc">${t.reinstallDesc}</div>
                    </div>
                    <button type="button" class="btn-secondary" style="min-height:44px;" data-action="reinstall-app" ${state.isReinstalling ? 'disabled' : ''}>
                      <span class="${state.isReinstalling ? 'spin-icon' : ''}" style="display:inline-flex;">${ICON.refresh}</span>
                      <span>${state.isReinstalling ? t.reinstallingBtn : t.reinstallBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="settings-group">
                <div class="settings-group-title">${t.grpRef}</div>
                <div class="footer-row">
                  <button type="button" class="btn-secondary" style="min-height:44px;" data-action="open-modal" data-modal="rules">${ICON.book}<span>${t.rulesBtn}</span></button>
                  <button type="button" class="btn-secondary" style="min-height:44px;" data-action="open-modal" data-modal="box">${ICON.box}<span>${t.boxBtn}</span></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 4. INSTALL GUIDE MODAL (iPhone / Android / Desktop)
    if (state.modal === 'install_guide') {
      const steps = state.isIOS
        ? [t.iosStep1, t.iosStep2, t.iosStep3]
        : [t.otherStep1, t.otherStep2, t.otherStep3];

      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <h2 class="modal-title">${t.installGuideTitle}</h2>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <div class="ios-steps">
                ${steps
                  .map(
                    (txt, idx) => `
                  <div class="ios-step">
                    <span class="ios-step-num">${idx + 1}</span>
                    <div>${txt}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <button type="button" class="btn-primary" data-action="close-modal">${t.gotIt}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 5. TEAM TRACKS MODAL (Mobile access to 1–21 tracks without scrolling play screen)
    if (state.modal === 'tracks') {
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <h2 class="modal-title">${t.tracksTitle}</h2>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <div class="track-list">${renderTracksListHtml(t)}</div>
            </div>
          </div>
        </div>
      `;
    }

    // 6. INSPECT TEAM'S TAKEN CARDS MODAL
    if (state.modal === 'inspect') {
      const tm = state.teams.find((x) => x.id === state.inspectTeamId);
      if (!tm) return '';
      const listHtml =
        tm.cards.length === 0
          ? `<p style="text-align:center;color:var(--ink-muted);padding:24px 0;">${t.noCardsYet}</p>`
          : `<p style="margin:0 0 12px;font-size:13px;color:var(--ink-muted);">${t.cardsUpNote}</p>` +
            tm.cards
              .map(
                (pl, idx) => `
              <div class="played-mini-card">
                <div style="min-width:0;">
                  <div style="font-size:11px;font-weight:700;color:var(--gold-bright);margin-bottom:3px;">${t.cardRound(idx + 1, pl.roundTaken)}</div>
                  <div style="font-size:13px;font-weight:700;line-height:1.35;">${escapeHtml(cardQ(pl.card, state.lang))}</div>
                </div>
                <div style="text-align:right;padding-left:10px;border-left:1px solid rgba(255,255,255,0.2);flex-shrink:0;">
                  <div style="font-size:10px;opacity:0.78;">${t.estShort}</div>
                  <div class="font-display tabular-nums" style="font-size:22px;font-weight:700;color:var(--gold-bright);">~${pl.guessedValue}</div>
                </div>
              </div>
            `
              )
              .join('');

      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                <button type="button" class="modal-close-btn" data-action="open-modal" data-modal="tracks" aria-label="${t.back}">${ICON.back}</button>
                <span class="team-swatch" style="background:${tm.color.hex}"></span>
                <h2 class="modal-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.teamCardsTitle(tm.name))}</h2>
              </div>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">${listHtml}</div>
          </div>
        </div>
      `;
    }

    // 7. FINALE CARD DETAIL & FACT MODAL
    if (state.modal === 'fact' && state.factContext) {
      const tm = state.teams.find((x) => x.id === state.factContext.teamId);
      const pl = tm && tm.cards[state.factContext.idx];
      if (!pl) return '';
      const factText = cardFact(pl.card, state.lang);
      return `
        <div class="modal-backdrop" data-action="close-modal">
          <div class="modal-sheet" data-stop-prop="1">
            <div class="sheet-handle"></div>
            <div class="modal-header">
              <h2 class="modal-title">${t.factModalTitle}</h2>
              <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
            </div>
            <div class="modal-body">
              <div class="fact-detail-answer">
                <div>
                  <div style="font-size:11px;font-weight:800;text-transform:uppercase;opacity:0.75;">${t.realAnswerCaption}</div>
                  <div class="tabular-nums" style="font-size:13px;font-weight:700;margin-top:4px;">${t.guessedShort(pl.guessedValue)}</div>
                </div>
                <div class="fact-detail-big tabular-nums">${formatNum(pl.card.answer)}</div>
              </div>
              <p style="margin:0 0 12px;font-size:15px;font-weight:700;line-height:1.4;color:var(--ink);">${escapeHtml(cardQ(pl.card, state.lang))}</p>
              <div class="fact-detail-box">${escapeHtml(factText || t.noFactText)}</div>
            </div>
          </div>
        </div>
      `;
    }

    // 8. RULES / STATS / CARD BOX TABBED MODAL
    const allCount = getAllBoxCards().length;
    const remCount = getRemainingCount();
    let bodyHtml = '';

    if (state.modal === 'rules') {
      bodyHtml = t.rulesHtml;
    } else if (state.modal === 'stats') {
      const maxDist = Math.max.apply(null, [1].concat(Object.values(DATA.OFFICIAL_DISTRIBUTION)));
      const bars = Object.entries(DATA.OFFICIAL_DISTRIBUTION)
        .map(function ([val, cnt]) {
          const num = Number(val);
          const pct = (cnt / maxDist) * 100;
          const col = num >= 3 && num <= 7 ? '#0B4A37' : num === 0 || num === 10 ? '#E06224' : '#128E88';
          return `
            <div class="stats-bar-row">
              <span class="font-display tabular-nums" style="width:24px;text-align:right;font-weight:700;">${formatNum(num)}</span>
              <div class="stats-bar-track">
                <div class="stats-bar-fill tabular-nums" style="width:${pct}%;background:${col};">${t.cardsWord(cnt)}</div>
              </div>
            </div>`;
        })
        .join('');

      bodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:10px;border-bottom:1px solid var(--border);margin-bottom:12px;">
          <div>
            <div class="font-display" style="font-size:18px;font-weight:700;text-transform:uppercase;color:var(--emerald-ink);">${t.statsTitle}</div>
            <div style="font-size:12px;color:var(--ink-muted);">${t.statsSub}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;color:var(--ink-muted);">${t.avgLbl}</div>
            <div class="font-display tabular-nums" style="font-size:26px;font-weight:700;color:var(--emerald-ink);">5.0</div>
          </div>
        </div>
        <div>${bars}</div>
        <p style="margin:12px 0 0;font-size:12px;color:var(--ink-muted);">${t.statsFoot}</p>
      `;
    } else if (state.modal === 'box') {
      const numBtns = Array.from({ length: 11 }, (_, n) => {
        const active = state.customAnswer === n;
        return `<button type="button" class="key-num tabular-nums ${active ? 'selected' : ''}" style="height:38px;font-size:16px;${active ? 'background:var(--emerald);' : ''}" data-action="set-custom-ans" data-val="${n}">${n}</button>`;
      }).join('');

      const customList =
        state.customCards.length > 0
          ? `<div style="margin-top:16px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">${t.yourCards(state.customCards.length)}</div>
              ${state.customCards
                .map(
                  (c) => `
                <div class="setting-row" style="background:var(--surface-soft);border:1px solid var(--border);border-radius:13px;">
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(c.question)}</div>
                    <div style="font-size:11px;color:var(--ink-muted);">${t.customHidden}</div>
                  </div>
                  <button type="button" class="modal-close-btn" style="color:var(--danger);background:var(--danger-bg);" data-action="del-custom" data-id="${c.id}">${ICON.trash}</button>
                </div>`
                )
                .join('')}
            </div>`
          : '';

      bodyHtml = `
        <div class="settings-card" style="padding:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
          <div>
            <div style="font-size:12px;font-weight:600;color:var(--ink-muted);">${t.boxRemLbl}</div>
            <div class="font-display tabular-nums" style="font-size:28px;font-weight:700;color:var(--emerald-ink);">${remCount} <span style="font-size:16px;color:var(--ink-muted);">/ ${allCount}</span></div>
            <div style="font-size:11px;color:var(--ink-muted);margin-top:2px;">${t.boxRemNote}</div>
          </div>
          <button type="button" class="btn-secondary" style="width:auto;min-height:42px;padding:0 14px;" data-action="reset-box" ${state.usedCardIds.length === 0 ? 'disabled' : ''}>${t.reshuffleBtn}</button>
        </div>

        <form id="custom-card-form" class="settings-card" style="padding:14px;display:flex;flex-direction:column;gap:10px;">
          <div class="font-display" style="font-size:17px;font-weight:700;text-transform:uppercase;color:var(--emerald-ink);">${t.addTitle}</div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;color:var(--ink-muted);margin-bottom:4px;">${t.qLbl}</label>
            <input id="custom-q-input" class="form-input" type="text" placeholder="${escapeHtml(t.qPlaceholder)}" />
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">${t.aLbl} <strong style="color:var(--emerald-ink);">${state.customAnswer}</strong></label>
            <div class="guess-keypad">${numBtns}</div>
          </div>
          <div>
            <label style="display:block;font-size:12px;font-weight:700;color:var(--ink-muted);margin-bottom:4px;">${t.fLbl}</label>
            <input id="custom-f-input" class="form-input" type="text" placeholder="${escapeHtml(t.fPlaceholder)}" />
          </div>
          ${state.customError ? `<div style="font-size:12px;font-weight:700;color:var(--danger);">${escapeHtml(state.customError)}</div>` : ''}
          <button type="submit" class="btn-primary" style="min-height:44px;">${t.addBtn}</button>
        </form>
        ${customList}
      `;
    }

    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" data-stop-prop="1">
          <div class="sheet-handle"></div>
          <div class="modal-header">
            <h2 class="modal-title">${t.modalRefTitle}</h2>
            <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="${t.close}">${ICON.close}</button>
          </div>
          <div style="padding:10px 18px 4px;flex-shrink:0;">
            <div class="segmented full">
              <button type="button" class="seg-btn ${state.modal === 'rules' ? 'active' : ''}" data-action="open-modal" data-modal="rules">${t.tabRules}</button>
              <button type="button" class="seg-btn ${state.modal === 'stats' ? 'active' : ''}" data-action="open-modal" data-modal="stats">${t.tabStats}</button>
              <button type="button" class="seg-btn ${state.modal === 'box' ? 'active' : ''}" data-action="open-modal" data-modal="box">${t.tabBox(remCount)}</button>
            </div>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 10. MAIN RENDER & DYNAMIC BINDINGS
  // =========================================================================
  function render(animateScreen) {
    applyTheme();
    syncWakeLock();

    const t = I18N[state.lang];
    document.documentElement.lang = state.lang;
    document.title = t.docTitle;

    const animClass =
      animateScreen && state.navAnim !== 'none' ? 'screen-anim-' + state.navAnim : '';

    let screenHtml = '';
    if (state.screen === 'home') screenHtml = renderHome(t, animClass);
    else if (state.screen === 'setup_teams') screenHtml = renderSetupTeams(t, animClass);
    else if (state.screen === 'setup_mode') screenHtml = renderSetupMode(t, animClass);
    else if (state.screen === 'playing') screenHtml = renderPlaying(t, animClass);
    else if (state.screen === 'finale') screenHtml = renderFinale(t, animClass);
    else screenHtml = renderVerdict(t, animClass);

    const root = document.getElementById('app');
    root.innerHTML = `
      <div class="app-shell">
        ${renderTopbar(t)}
        <main class="app-stage">${screenHtml}</main>
      </div>
      ${renderModal(t)}
      ${state.toast ? `<div class="toast" role="status">${escapeHtml(state.toast)}</div>` : ''}
    `;

    state.navAnim = 'none';
    bindDynamicControls();
  }

  function bindDynamicControls() {
    // Hold-to-peek direct DOM listener (zero lag, instant release close!)
    const holdBtn = document.getElementById('hold-peek-btn');
    if (holdBtn) {
      const t = I18N[state.lang];
      const setPeekVisual = function (open) {
        const cardInner = document.getElementById('active-card-inner');
        const lbl = document.getElementById('hold-peek-label');
        const statusEl = document.getElementById('peek-status-text');
        const doneBtn = document.getElementById('complete-handoff-btn');
        if (cardInner) cardInner.classList.toggle('is-flipped', open);
        holdBtn.classList.toggle('peeking', open);
        if (lbl) lbl.textContent = open ? t.releaseHide : t.holdPeek;
        if (open && !state.hasPeeked) {
          state.hasPeeked = true;
          if (statusEl) statusEl.textContent = t.peekDone;
          if (doneBtn) doneBtn.disabled = false;
        }
      };

      holdBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (!state.peekLocked) {
          feedback.flip();
          setPeekVisual(true);
        }
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        holdBtn.addEventListener(ev, function () {
          if (!state.peekLocked) {
            setPeekVisual(false);
          }
        });
      });
      holdBtn.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    }

    // Custom card form submit
    const customForm = document.getElementById('custom-card-form');
    if (customForm) {
      customForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const qInput = document.getElementById('custom-q-input');
        const fInput = document.getElementById('custom-f-input');
        const q = (qInput.value || '').trim();
        const f = (fInput.value || '').trim();
        if (q.length < 6) {
          state.customError = I18N[state.lang].qErr;
          render(false);
          return;
        }
        state.customCards.unshift({
          id: 'custom-' + Date.now(),
          question: q,
          answer: state.customAnswer,
          fact: f || undefined,
          isCustom: true,
        });
        safeSet(KEYS.CUSTOM, state.customCards);
        state.customAnswer = 5;
        state.customError = '';
        feedback.reveal(false);
        showToast(I18N[state.lang].toastAdded);
        render(false);
      });
    }
  }

  // =========================================================================
  // 11. DELEGATED EVENT HANDLERS
  // =========================================================================
  const appRoot = document.getElementById('app');

  appRoot.addEventListener('input', function (e) {
    const target = e.target;
    if (target && target.hasAttribute('data-team-input')) {
      const idx = Number(target.getAttribute('data-team-input'));
      state.teamNames[idx] = target.value;
    }
  });

  appRoot.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.classList.contains('modal-backdrop') && e.target !== el) {
      return;
    }

    const action = el.getAttribute('data-action');
    const t = I18N[state.lang];

    switch (action) {
      case 'toggle-lang':
        toggleLang();
        break;
      case 'open-modal':
        feedback.tap();
        state.modal = el.getAttribute('data-modal');
        state.customError = '';
        render(false);
        break;
      case 'close-modal':
        feedback.tap();
        state.modal = null;
        state.inspectTeamId = null;
        state.factContext = null;
        render(false);
        break;

      // Settings controls
      case 'toggle-sound':
        state.soundEnabled = !state.soundEnabled;
        safeSet(KEYS.SOUND, state.soundEnabled);
        feedback.toggle();
        render(false);
        break;
      case 'toggle-haptics':
        state.hapticsEnabled = !state.hapticsEnabled;
        safeSet(KEYS.HAPTICS, state.hapticsEnabled);
        feedback.toggle();
        render(false);
        break;
      case 'set-theme':
        state.theme = el.getAttribute('data-val');
        safeSet(KEYS.THEME, state.theme);
        feedback.tap();
        render(false);
        break;
      case 'toggle-wakelock':
        state.wakeLockEnabled = !state.wakeLockEnabled;
        safeSet(KEYS.WAKELOCK, state.wakeLockEnabled);
        feedback.toggle();
        syncWakeLock();
        render(false);
        break;
      case 'toggle-reload-guard':
        state.reloadGuardEnabled = !state.reloadGuardEnabled;
        safeSet(KEYS.RELOAD_GUARD, state.reloadGuardEnabled);
        feedback.toggle();
        render(false);
        break;
      case 'install-pwa':
        if (state.deferredPrompt) {
          state.deferredPrompt.prompt();
          state.deferredPrompt.userChoice.then(function (res) {
            if (res && res.outcome === 'accepted') {
              state.isInstalled = true;
              state.deferredPrompt = null;
              render(false);
            }
          });
        }
        break;

      // Home & Wizard navigation
      case 'resume-game':
        resumeSavedGame();
        break;
      case 'confirm-delete-save':
        feedback.stop();
        clearSavedSession();
        state.modal = null;
        showToast(t.toastDeletedSave);
        render(false);
        break;
      case 'go-setup-teams':
        feedback.tap();
        navigateTo('setup_teams', 'forward');
        render(true);
        break;
      case 'go-setup-teams-back':
        feedback.tap();
        navigateTo('setup_teams', 'back');
        render(true);
        break;
      case 'go-setup-mode':
        feedback.tap();
        navigateTo('setup_mode', 'forward');
        render(true);
        break;
      case 'go-home-back':
        feedback.tap();
        state.modal = null;
        navigateTo('home', 'back');
        render(true);
        break;
      case 'save-exit-home':
        feedback.tap();
        persistSession();
        state.modal = null;
        navigateTo('home', 'back');
        showToast(t.toastSavedExit);
        render(true);
        break;
      case 'delete-exit-home':
        feedback.stop();
        clearSavedSession();
        state.modal = null;
        navigateTo('home', 'back');
        showToast(t.toastDeletedSave);
        render(true);
        break;
      case 'finish-to-home':
        feedback.tap();
        clearSavedSession();
        state.modal = null;
        navigateTo('home', 'back');
        render(true);
        break;

      // Setup config
      case 'set-team-count':
        feedback.tap();
        state.teamCount = Number(el.getAttribute('data-val'));
        render(false);
        break;
      case 'set-mode':
        feedback.tap();
        state.mode = el.getAttribute('data-val');
        render(false);
        break;
      case 'set-21-rule':
        feedback.tap();
        state.exact21Rule = el.getAttribute('data-val');
        render(false);
        break;
      case 'start-game':
        startNewParty(false);
        break;

      // Playing actions
      case 'pick-guess':
        feedback.tap();
        state.pendingGuess = Number(el.getAttribute('data-val'));
        persistSession();
        render(false);
        break;
      case 'confirm-take':
        if (state.pendingGuess !== null) {
          feedback.flip();
          state.turnStage = 'handoff';
          state.peekLocked = false;
          state.hasPeeked = false;
          persistSession();
          render(false);
        }
        break;
      case 'toggle-lock-peek':
        state.peekLocked = !state.peekLocked;
        if (state.peekLocked) {
          state.hasPeeked = true;
          feedback.flip();
        } else {
          feedback.tap();
        }
        render(false);
        break;
      case 'complete-handoff':
        completeHandoff();
        break;
      case 'stop-team':
        stopActiveTeam();
        break;
      case 'stop-locked-hint':
        feedback.tap();
        showToast(t.stopLockedToast);
        render(false);
        break;
      case 'adj-est': {
        const tm = state.teams.find((x) => x.id === el.getAttribute('data-team'));
        const delta = Number(el.getAttribute('data-delta'));
        if (tm) {
          feedback.tap();
          tm.estimatedSum = Math.max(0, Math.min(35, tm.estimatedSum + delta));
          persistSession();
          render(false);
        }
        break;
      }
      case 'inspect-team':
        feedback.tap();
        state.inspectTeamId = el.getAttribute('data-team');
        state.modal = 'inspect';
        render(false);
        break;

      // Finale actions
      case 'focus-finale-team':
        feedback.tap();
        state.finaleFocusTeamId = el.getAttribute('data-team');
        render(false);
        break;
      case 'finale-card-tap': {
        const tm = state.teams.find((x) => x.id === el.getAttribute('data-team'));
        const idx = Number(el.getAttribute('data-idx'));
        if (tm && tm.cards[idx]) {
          const item = tm.cards[idx];
          if (!item.revealed) {
            item.revealed = true;
            const sum = tm.cards.filter((c) => c.revealed).reduce((s, c) => s + c.card.answer, 0);
            if (sum > 21) feedback.bust();
            else feedback.reveal(item.card.answer >= 7);
            const justFinished = checkOutcomeIfDone();
            persistSession();
            render(false);
            if (justFinished) {
              setTimeout(function () {
                if (state.screen === 'finale' && state.outcome) {
                  navigateTo('verdict', 'forward');
                  persistSession();
                  render(true);
                }
              }, 700);
            }
          } else {
            feedback.tap();
            state.factContext = { teamId: tm.id, idx: idx };
            state.modal = 'fact';
            render(false);
          }
        }
        break;
      }
      case 'flip-next-card': {
        const tm = state.teams.find((x) => x.id === el.getAttribute('data-team'));
        if (tm) {
          const idx = tm.cards.findIndex((c) => !c.revealed);
          if (idx !== -1) {
            tm.cards[idx].revealed = true;
            const sum = tm.cards.filter((c) => c.revealed).reduce((s, c) => s + c.card.answer, 0);
            if (sum > 21) feedback.bust();
            else feedback.reveal(tm.cards[idx].card.answer >= 7);
            const justFinished = checkOutcomeIfDone();
            persistSession();
            render(false);
            if (justFinished) {
              setTimeout(function () {
                if (state.screen === 'finale' && state.outcome) {
                  navigateTo('verdict', 'forward');
                  persistSession();
                  render(true);
                }
              }, 700);
            }
          }
        }
        break;
      }
      case 'reveal-team': {
        const tm = state.teams.find((x) => x.id === el.getAttribute('data-team'));
        if (tm) {
          tm.cards.forEach((c) => (c.revealed = true));
          const sum = tm.cards.reduce((s, c) => s + c.card.answer, 0);
          if (sum > 21) feedback.bust();
          else feedback.reveal(true);
          const justFinished = checkOutcomeIfDone();
          persistSession();
          render(false);
          if (justFinished) {
            setTimeout(function () {
              if (state.screen === 'finale' && state.outcome) {
                navigateTo('verdict', 'forward');
                persistSession();
                render(true);
              }
            }, 700);
          }
        }
        break;
      }
      case 'reveal-all': {
        state.teams.forEach((tm) => tm.cards.forEach((c) => (c.revealed = true)));
        checkOutcomeIfDone();
        navigateTo('verdict', 'forward');
        persistSession();
        render(true);
        break;
      }
      case 'go-verdict':
        feedback.tap();
        navigateTo('verdict', 'forward');
        persistSession();
        render(true);
        break;
      case 'back-to-finale':
        feedback.tap();
        navigateTo('finale', 'back');
        persistSession();
        render(true);
        break;
      case 'next-game':
        startNewParty(state.mode === 'super');
        break;
      case 'reset-series-play':
        startNewParty(false);
        break;

      // Box actions
      case 'reset-box':
        state.usedCardIds = [];
        safeSet(KEYS.USED, []);
        feedback.flip();
        showToast(t.toastReturned);
        render(false);
        break;
      case 'set-custom-ans':
        feedback.tap();
        state.customAnswer = Number(el.getAttribute('data-val'));
        render(false);
        break;
      case 'del-custom':
        feedback.tap();
        state.customCards = state.customCards.filter((c) => c.id !== el.getAttribute('data-id'));
        safeSet(KEYS.CUSTOM, state.customCards);
        render(false);
        break;

      // Isolated Safe Reinstall (preserves ALL vanilka_blindjack_v1_* saves & never touches other GitHub Pages apps)
      case 'reinstall-app': {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          showToast(t.toastOfflineReinstall);
          render(false);
          break;
        }
        if (state.isReinstalling) break;
        feedback.tap();
        state.isReinstalling = true;
        state.skipBeforeUnload = true;
        persistSession();
        sessionFlagSet(REINSTALLED_KEY, '1');
        render(false);

        const expectedScope = new URL('./', window.location.href).href;
        const tasks = [];

        if ('serviceWorker' in navigator) {
          tasks.push(
            navigator.serviceWorker
              .getRegistrations()
              .then(function (regs) {
                return Promise.all(
                  regs
                    .filter(function (reg) {
                      return reg.scope === expectedScope;
                    })
                    .map(function (reg) {
                      return reg.unregister();
                    })
                );
              })
              .catch(function () {})
          );
        }

        if ('caches' in window) {
          tasks.push(
            caches
              .keys()
              .then(function (keys) {
                return Promise.all(
                  keys
                    .filter(function (key) {
                      return key.startsWith('vanilka-blindjack-cache-');
                    })
                    .map(function (key) {
                      return caches.delete(key);
                    })
                );
              })
              .catch(function () {})
          );
        }

        const coreUrls = [
          './index.html',
          './styles.css',
          './cards.js',
          './app.js',
          './manifest.webmanifest',
          './sw.js',
          './icons/icon.svg',
          './icons/pwa-192x192.png',
          './icons/pwa-512x512.png',
          './icons/pwa-maskable-512x512.png',
          './icons/apple-touch-icon.png',
        ];

        Promise.all(tasks)
          .then(function () {
            return Promise.all(
              coreUrls.map(function (url) {
                return fetch(url, { cache: 'reload' }).catch(function () {});
              })
            );
          })
          .finally(function () {
            window.location.reload();
          });
        break;
      }
    }
  });

  // Initial render
  render(true);
})();
