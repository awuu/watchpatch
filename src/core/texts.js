'use strict';

// Wszystkie teksty aplikacji. Okna dostają gotowe napisy.

const TEXTS = {
  en: {
    watch: 'Watch a bar', stop: 'Stop', close: 'Close', again: 'Select again',
    settings: 'Settings…', quit: 'Quit',
    status: {
      searching: 'Looking', unseen: 'Not found', endless: 'Endless', running: 'In progress',
      stuck: 'Stuck', done: 'Finished', vanished: 'Lost',
    },
    reading: 'Reading the bar…', measuring: 'Measuring speed…',
    unseen: 'I can’t see a bar here',
    endless: 'This bar never ends',
    about: (time) => `About ${time}`,
    stuck: (percent, time) => `At ${percent}% for ${time}`,
    done: (time) => `Done in ${time}`,
    vanished: (percent) => `Bar vanished at ${percent}%`,
    notify: {
      done: ['Your task is finished', (v) => `The bar reached the end. Watched for ${v.time}.`],
      stuck: ['Your task looks stuck', (v) => `It has been at ${v.percent}% for ${v.time}.`],
      vanished: ['The bar vanished', (v) => `Last seen at ${v.percent}%. The task may have finished, or its window was closed or covered.`],
    },
    units: { s: 's', min: 'min', h: 'h' },
    phone: { idle: 'Nothing to watch', idleStatus: 'Ready', caption: 'On your computer', offline: 'No connection' },
    select: {
      hint: 'Drag a box around the whole progress bar', keys: 'Esc cancels. Arrow keys move the box, Shift + arrows resize it, Enter confirms.',
      small: 'Too small. Select the whole bar, including its end.', big: 'Too big. Select just the bar.',
    },
    home: {
      headline: 'Know when it’s done', lead: 'Select a progress bar in any program. You’ll see how long is left, and hear when it finishes or gets stuck.', example: 'About 4 min', exampleStatus: 'In progress',
      tray: 'Close this window and WatchPatch stays by the clock.', noTray: 'Closing this window quits WatchPatch.',
      author: 'Made by', settings: 'Settings', shortcut: 'Shortcut', shortcutHelp: 'Click it, then press new keys',
      sound: 'Notification sound', autostart: 'Start with Windows', language: 'Language', system: 'Same as Windows',
      privacy: 'The image stays in memory. Nothing is saved or sent.',
      background: 'Keep running in the background', backgroundHelp: 'The shortcut works at any time',
      phone: 'Phone panel', phoneHelp: 'See the progress on your phone', phoneScan: 'Scan with your phone',
      phoneNote: 'Same Wi-Fi only. If Windows asks, allow access on private networks.',
      privacyPhone: 'The selected area goes only to phones that have this link. Nothing is saved.',
      phoneFailed: 'The phone panel can’t start. Check that this computer is connected to your home network.',
      taken: (keys) => `${keys} is used by another program. Choose a different shortcut.`,
      invalid: 'Use Win, Ctrl, Alt or Shift together with a letter, digit or F key.',
    },
  },
  pl: {
    watch: 'Obserwuj pasek', stop: 'Stop', close: 'Zamknij', again: 'Zaznacz ponownie',
    settings: 'Ustawienia…', quit: 'Wyjście',
    status: {
      searching: 'Szukam', unseen: 'Nie widzę', endless: 'Bez końca', running: 'W toku',
      stuck: 'Utknęło', done: 'Gotowe', vanished: 'Zgubione',
    },
    reading: 'Czytam pasek…', measuring: 'Liczę tempo…',
    unseen: 'Nie widzę tu paska',
    endless: 'Ten pasek nie ma końca',
    about: (time) => `Około ${time}`,
    stuck: (percent, time) => `Stoi na ${percent}% od ${time}`,
    done: (time) => `Trwało ${time}`,
    vanished: (percent) => `Pasek zniknął na ${percent}%`,
    notify: {
      done: ['Zadanie skończone', (v) => `Pasek doszedł do końca. Obserwowany przez ${v.time}.`],
      stuck: ['Zadanie chyba utknęło', (v) => `Stoi na ${v.percent}% od ${v.time}.`],
      vanished: ['Pasek zniknął', (v) => `Ostatnio był na ${v.percent}%. Zadanie mogło się skończyć albo okno zostało zamknięte lub zasłonięte.`],
    },
    units: { s: 's', min: 'min', h: 'godz.' },
    phone: { idle: 'Nic nie obserwuję', idleStatus: 'Gotowe', caption: 'Na komputerze', offline: 'Brak połączenia' },
    select: {
      hint: 'Zaznacz myszką cały pasek postępu', keys: 'Esc anuluje. Strzałki przesuwają ramkę, Shift i strzałki zmieniają jej rozmiar, Enter zatwierdza.',
      small: 'Za mało. Zaznacz cały pasek, razem z końcem.', big: 'Za dużo. Zaznacz tylko pasek.',
    },
    home: {
      headline: 'Wiesz, kiedy koniec', lead: 'Zaznacz pasek postępu w dowolnym programie. Zobaczysz, ile zostało, i dostaniesz znać, gdy się skończy albo utknie.', example: 'Około 4 min', exampleStatus: 'W toku',
      tray: 'Po zamknięciu okna WatchPatch zostaje obok zegara.', noTray: 'Zamknięcie tego okna kończy WatchPatch.',
      author: 'Autor:', settings: 'Ustawienia', shortcut: 'Skrót', shortcutHelp: 'Kliknij i naciśnij nowe klawisze',
      sound: 'Dźwięk powiadomień', autostart: 'Start razem z Windows', language: 'Język', system: 'Taki jak w Windows',
      privacy: 'Obraz jest tylko w pamięci. Nic nie jest zapisywane ani wysyłane.',
      background: 'Działaj w tle', backgroundHelp: 'Skrót działa w każdej chwili',
      phone: 'Panel na telefon', phoneHelp: 'Podgląd postępu w telefonie', phoneScan: 'Zeskanuj telefonem',
      phoneNote: 'Tylko w tej samej sieci Wi-Fi. Gdy Windows zapyta, zezwól na dostęp w sieciach prywatnych.',
      privacyPhone: 'Zaznaczony fragment trafia tylko do telefonów, które mają ten link. Nic nie jest zapisywane.',
      phoneFailed: 'Panel na telefon nie może ruszyć. Sprawdź, czy komputer jest połączony z siecią domową.',
      taken: (keys) => `${keys} jest zajęty przez inny program. Wybierz inny skrót.`,
      invalid: 'Użyj Win, Ctrl, Alt lub Shift razem z literą, cyfrą albo klawiszem F.',
    },
  },
  zh: {
    watch: '监视进度条', stop: '停止', close: '关闭', again: '重新选择',
    settings: '设置…', quit: '退出',
    status: {
      searching: '查找中', unseen: '未找到', endless: '无限循环', running: '进行中',
      stuck: '卡住了', done: '已完成', vanished: '已丢失',
    },
    reading: '正在读取进度条…', measuring: '正在计算速度…',
    unseen: '这里没有看到进度条',
    endless: '这个进度条没有终点',
    about: (time) => `大约 ${time}`,
    stuck: (percent, time) => `停在 ${percent}% 已 ${time}`,
    done: (time) => `用时 ${time}`,
    vanished: (percent) => `进度条在 ${percent}% 时消失`,
    notify: {
      done: ['任务已完成', (v) => `进度条已走到终点。监视时长：${v.time}。`],
      stuck: ['任务可能卡住了', (v) => `已在 ${v.percent}% 停留 ${v.time}。`],
      vanished: ['进度条消失了', (v) => `最后看到时为 ${v.percent}%。任务可能已完成，也可能是窗口被关闭或遮挡。`],
    },
    units: { s: '秒', min: '分钟', h: '小时' },
    phone: { idle: '当前没有监视', idleStatus: '就绪', caption: '电脑上的画面', offline: '连接已断开' },
    select: {
      hint: '拖动鼠标框选整个进度条', keys: 'Esc 取消。方向键移动选框，Shift + 方向键调整大小，Enter 确认。',
      small: '太小了。请框选整个进度条，包括末端。', big: '太大了。请只框选进度条。',
    },
    home: {
      headline: '何时完成，一目了然', lead: '在任意程序中框选进度条，即可看到剩余时间，并在完成或卡住时收到通知。', example: '大约 4 分钟', exampleStatus: '进行中',
      tray: '关闭此窗口后，WatchPatch 会留在时钟旁边。', noTray: '关闭此窗口将退出 WatchPatch。',
      author: '作者：', settings: '设置', shortcut: '快捷键', shortcutHelp: '点击后按下新的按键',
      sound: '通知声音', autostart: '随 Windows 启动', language: '语言', system: '跟随 Windows',
      privacy: '画面只保存在内存中，不会保存或发送。',
      background: '在后台运行', backgroundHelp: '快捷键随时可用',
      phone: '手机面板', phoneHelp: '在手机上查看进度', phoneScan: '用手机扫描',
      phoneNote: '仅限同一 Wi-Fi。如果 Windows 询问，请允许在专用网络上访问。',
      privacyPhone: '所选区域只发送给拥有此链接的手机，不会保存。',
      phoneFailed: '手机面板无法启动。请检查电脑是否已连接到家庭网络。',
      taken: (keys) => `${keys} 已被其他程序占用，请选择其他快捷键。`,
      invalid: '请将 Win、Ctrl、Alt 或 Shift 与字母、数字或 F 键组合使用。',
    },
  },
  ru: {
    watch: 'Следить за полосой', stop: 'Стоп', close: 'Закрыть', again: 'Выбрать заново',
    settings: 'Настройки…', quit: 'Выход',
    status: {
      searching: 'Поиск', unseen: 'Не найдено', endless: 'Без конца', running: 'Выполняется',
      stuck: 'Зависло', done: 'Готово', vanished: 'Потеряно',
    },
    reading: 'Читаю полосу…', measuring: 'Измеряю скорость…',
    unseen: 'Здесь нет полосы',
    endless: 'У этой полосы нет конца',
    about: (time) => `Около ${time}`,
    stuck: (percent, time) => `${percent}% уже ${time}`,
    done: (time) => `Готово за ${time}`,
    vanished: (percent) => `Полоса исчезла на ${percent}%`,
    notify: {
      done: ['Задача завершена', (v) => `Полоса дошла до конца. Время наблюдения: ${v.time}.`],
      stuck: ['Задача, похоже, зависла', (v) => `Полоса стоит на ${v.percent}% уже ${v.time}.`],
      vanished: ['Полоса исчезла', (v) => `Последнее значение: ${v.percent}%. Возможно, задача завершилась либо окно закрыли или заслонили.`],
    },
    units: { s: 'с', min: 'мин', h: 'ч' },
    phone: { idle: 'Наблюдения нет', idleStatus: 'Готово к работе', caption: 'На компьютере', offline: 'Нет связи' },
    select: {
      hint: 'Обведите мышью всю полосу прогресса', keys: 'Esc — отмена. Стрелки двигают рамку, Shift + стрелки меняют размер, Enter подтверждает.',
      small: 'Слишком мало. Выделите всю полосу вместе с концом.', big: 'Слишком много. Выделите только полосу.',
    },
    home: {
      headline: 'Вы узнаете, когда готово', lead: 'Выделите полосу прогресса в любой программе. Вы увидите, сколько осталось, и узнаете, если она дойдёт до конца или зависнет.', example: 'Около 4 мин', exampleStatus: 'Выполняется',
      tray: 'Закройте окно, и WatchPatch останется возле часов.', noTray: 'Если закрыть это окно, WatchPatch завершит работу.',
      author: 'Автор:', settings: 'Настройки', shortcut: 'Сочетание клавиш', shortcutHelp: 'Нажмите сюда, затем новые клавиши',
      sound: 'Звук уведомлений', autostart: 'Запуск вместе с Windows', language: 'Язык', system: 'Как в Windows',
      privacy: 'Изображение хранится только в памяти. Ничего не сохраняется и не отправляется.',
      background: 'Работать в фоне', backgroundHelp: 'Сочетание работает в любой момент',
      phone: 'Панель для телефона', phoneHelp: 'Прогресс на экране телефона', phoneScan: 'Отсканируйте телефоном',
      phoneNote: 'Только в той же сети Wi-Fi. Если Windows спросит, разрешите доступ в частных сетях.',
      privacyPhone: 'Выделенная область видна только телефонам с этой ссылкой. Ничего не сохраняется.',
      phoneFailed: 'Панель для телефона не запускается. Проверьте, подключён ли компьютер к домашней сети.',
      taken: (keys) => `${keys} уже использует другая программа. Выберите другое сочетание.`,
      invalid: 'Используйте Win, Ctrl, Alt или Shift вместе с буквой, цифрой или клавишей F.',
    },
  },
};

// Nazwy języków zawsze we własnym języku, bo wybiera je ktoś, kto innych może nie znać.
const LANGUAGES = { en: 'English', pl: 'Polski', zh: '中文', ru: 'Русский' };

const pickLanguage = (setting, system) => {
  if (TEXTS[setting]) return setting;
  const code = system.toLowerCase().slice(0, 2);
  return TEXTS[code] ? code : 'en';
};

function formatTime(seconds, texts) {
  const { s, min, h } = texts.units;
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} ${s}`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ${min}`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} ${h}${rest ? ` ${rest} ${min}` : ''}`;
}

// 99,7% to jeszcze nie 100%, więc procent zaokrąglamy w dół.
const wholePercent = (view) => (view.percent === null ? null : view.state === 'done' ? 100 : Math.min(99, Math.floor(view.percent + 0.3)));

// Zamienia opis ze state.js na to, co pokazuje miniaturka.
function describe(view, language) {
  const texts = TEXTS[language];
  const percent = wholePercent(view);
  const titles = {
    searching: () => texts.reading,
    unseen: () => texts.unseen,
    endless: () => texts.endless,
    running: () => (view.secondsLeft === null ? texts.measuring : texts.about(formatTime(view.secondsLeft, texts))),
    stuck: () => texts.stuck(percent, formatTime(view.stoodFor, texts)),
    done: () => texts.done(formatTime(view.watchedFor, texts)),
    vanished: () => texts.vanished(percent),
  };
  return {
    state: view.state, title: titles[view.state](), status: texts.status[view.state],
    percent: view.state === 'running' ? `${percent}%` : '', // w innych stanach jest już w tytule,
    progress: ['searching', 'unseen', 'endless'].includes(view.state) || percent === null ? 0 : percent / 100,
    again: ['unseen', 'endless', 'vanished'].includes(view.state) ? texts.again : '',
    stop: view.state === 'done' ? texts.close : texts.stop,
  };
}

// To samo dla telefonu. `frame` to numer ostatniej klatki albo null.
function describeForPhone(view, language, frame) {
  const { phone } = TEXTS[language];
  const common = { language, caption: phone.caption, offline: phone.offline, image: frame };
  if (!view) return { ...common, state: 'idle', title: phone.idle, status: phone.idleStatus, number: '', progress: 0, image: null };
  const { state, title, status, progress } = describe(view, language);
  const knows = ['running', 'stuck', 'done', 'vanished'].includes(state);
  return { ...common, state, title, status, progress, number: knows ? `${wholePercent(view)}%` : '' };
}

function describeEvent(view, language) {
  const texts = TEXTS[language];
  const [title, body] = texts.notify[view.event];
  const seconds = view.event === 'stuck' ? view.stoodFor : view.watchedFor;
  return { title, body: body({ percent: wholePercent(view), time: formatTime(seconds, texts) }) };
}

module.exports = { TEXTS, LANGUAGES, pickLanguage, formatTime, describe, describeForPhone, describeEvent };
