const SITE_TRANSLATIONS = {
  en: {
    'Articles': 'Articles',
    'Reading': 'Reading',
    'Writing': 'Writing',
    'Speaking / Spoken': 'Speaking / Spoken',
    'Mentor': 'Mentor',
    'Home': 'Home',
    'Post Comment': 'Post Comment',
    'Write your question or feedback...': 'Write your question or feedback...',
    'Your name': 'Your name',
    'No comments yet. Ask a question or share feedback above.': 'No comments yet. Ask a question or share feedback above.',
    'Live Speaking Partner': 'Live Speaking Partner',
    'Start Speaking Session': 'Start Speaking Session',
    'End Session': 'End Session',
    'Language:': 'Language:',
    'Sign Up': 'Sign Up',
    'Log In': 'Log In',
    'Log Out': 'Log Out',
    'Create an account or log in to start speaking': 'Create an account or log in to start speaking',
    'Post-Session Coaching Summary': 'Post-Session Coaching Summary',
    'Main Pattern to Fix:': 'Main Pattern to Fix:',
    'Natural Upgrade:': 'Natural Upgrade:',
    'Next Practice Drill:': 'Next Practice Drill:',
  },
  de: {
    'Articles': 'Artikel',
    'Reading': 'Lesen',
    'Writing': 'Schreiben',
    'Speaking / Spoken': 'Sprechen / Mündlich',
    'Mentor': 'Mentor',
    'Home': 'Start',
    'Post Comment': 'Kommentar senden',
    'Write your question or feedback...': 'Schreibe deine Frage oder dein Feedback...',
    'Your name': 'Dein Name',
    'No comments yet. Ask a question or share feedback above.': 'Noch keine Kommentare. Stelle oben eine Frage oder teile Feedback.',
    'Live Speaking Partner': 'Live-Sprachpartner (Englisch-Fokus)',
    'Start Speaking Session': 'Sprechsession starten',
    'End Session': 'Session beenden',
    'Language:': 'Sprache:',
    'Sign Up': 'Registrieren',
    'Log In': 'Anmelden',
    'Log Out': 'Abmelden',
    'Create an account or log in to start speaking': 'Konto erstellen oder anmelden, um zu sprechen',
    'Post-Session Coaching Summary': 'Coaching-Zusammenfassung nach der Session',
    'Main Pattern to Fix:': 'Wichtigstes Muster zum Verbessern:',
    'Natural Upgrade:': 'Natürliche Formulierung:',
    'Next Practice Drill:': 'Nächste Übung:',
  },
  ru: {
    'Articles': 'Статьи',
    'Reading': 'Чтение',
    'Writing': 'Письмо',
    'Speaking / Spoken': 'Речь / Говорение',
    'Mentor': 'Наставник',
    'Home': 'Главная',
    'Post Comment': 'Отправить комментарий',
    'Write your question or feedback...': 'Напишите ваш вопрос или отзыв...',
    'Your name': 'Ваше имя',
    'No comments yet. Ask a question or share feedback above.': 'Комментариев пока нет. Задайте вопрос или оставьте отзыв выше.',
    'Live Speaking Partner': 'Живой собеседник (фокус на английский)',
    'Start Speaking Session': 'Начать сессию',
    'End Session': 'Завершить сессию',
    'Language:': 'Язык:',
    'Sign Up': 'Регистрация',
    'Log In': 'Войти',
    'Log Out': 'Выйти',
    'Create an account or log in to start speaking': 'Создайте аккаунт или войдите, чтобы начать разговор',
    'Post-Session Coaching Summary': 'Итоги тренировки после сессии',
    'Main Pattern to Fix:': 'Главное для улучшения:',
    'Natural Upgrade:': 'Естественный вариант:',
    'Next Practice Drill:': 'Следующее упражнение:',
  },
  uz: {
    'Articles': 'Maqolalar',
    'Reading': 'Oʻqish',
    'Writing': 'Yozish',
    'Speaking / Spoken': 'Nutq / Gapirish',
    'Mentor': 'Mentor',
    'Home': 'Bosh sahifa',
    'Post Comment': 'Izoh qoldirish',
    'Write your question or feedback...': 'Savolingiz yoki fikringizni yozing...',
    'Your name': 'Ismingiz',
    'No comments yet. Ask a question or share feedback above.': 'Hozircha izohlar yoʻq. Yuqorida savol yoki fikr qoldiring.',
    'Live Speaking Partner': 'Jonli suhbatdosh (asosiy maqsad: ingliz tili)',
    'Start Speaking Session': 'Suhbatni boshlash',
    'End Session': 'Suhbatni tugatish',
    'Language:': 'Til:',
    'Sign Up': 'Roʻyxatdan oʻtish',
    'Log In': 'Kirish',
    'Log Out': 'Chiqish',
    'Create an account or log in to start speaking': 'Suhbatni boshlash uchun hisob yarating yoki kiring',
    'Post-Session Coaching Summary': 'Suhbatdan keyingi tahlil',
    'Main Pattern to Fix:': 'Asosiy eʼtibor beriladigan jihat:',
    'Natural Upgrade:': 'Tabiiyroq ifoda:',
    'Next Practice Drill:': 'Keyingi mashq:',
  },
};

const textNodeOriginals = new WeakMap();
const attrOriginals = new WeakMap();

export function applySiteLanguage(langCode = 'en') {
  const code = SITE_TRANSLATIONS[langCode] ? langCode : 'en';
  const dict = SITE_TRANSLATIONS[code];
  const enDict = SITE_TRANSLATIONS.en;

  document.documentElement.lang = code;
  try {
    localStorage.setItem('lds_ui_lang', code);
  } catch {}

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent) continue;
    if (['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION'].includes(parent.tagName)) continue;
    if (parent.closest('#live-transcript-box')) continue;

    if (!textNodeOriginals.has(node)) {
      textNodeOriginals.set(node, node.nodeValue);
    }
    const rawOriginal = textNodeOriginals.get(node);
    const trimmed = rawOriginal.trim();
    if (!trimmed) continue;

    const canonicalKey = enDict[trimmed] ? trimmed : Object.keys(enDict).find((k) =>
      Object.values(SITE_TRANSLATIONS).some((m) => m[k] === trimmed)
    ) || trimmed;

    const targetText = dict[canonicalKey] || rawOriginal.trim();
    const lead = rawOriginal.match(/^\s*/)?.[0] || '';
    const trail = rawOriginal.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${lead}${targetText}${trail}`;
  }

  for (const el of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (!attrOriginals.has(el)) {
      attrOriginals.set(el, el.getAttribute('placeholder'));
    }
    const origPh = attrOriginals.get(el);
    const canonicalKey = Object.keys(enDict).find((k) =>
      Object.values(SITE_TRANSLATIONS).some((m) => m[k] === origPh)
    ) || origPh;
    if (dict[canonicalKey]) {
      el.setAttribute('placeholder', dict[canonicalKey]);
    }
  }
}

export function getSavedSiteLanguage() {
  try {
    const saved = localStorage.getItem('lds_ui_lang');
    if (saved && SITE_TRANSLATIONS[saved]) return saved;
  } catch {}
  return 'en';
}
