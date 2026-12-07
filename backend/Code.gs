const INVITE_HEADERS = ['invite_hash', 'display_name', 'max_companions', 'active'];
const RESPONSE_HEADERS = [
  'invite_hash', 'updated_at', 'status', 'respondent_name', 'companions_json',
  'adults_count', 'children_count', 'total_confirmed', 'comment', 'request_id', 'processed_request_ids',
  'menu_preference', 'bar_preferences',
];
const MENU_OPTIONS = new Map([
  ['meat', 'Мясное'], ['vegetarian', 'Вегетарианское'],
]);
const BAR_OPTIONS = new Map([
  ['wine', 'Вино'], ['champagne', 'Шампанское'], ['spirits', 'Крепкие напитки'],
  ['non-alcoholic', 'Безалкогольные напитки'],
]);
const RSVP_ERRORS = Object.freeze({
  invalid: 'Проверьте поля и отправьте ответ ещё раз.',
  invite: 'Приглашение недействительно. Проверьте персональную ссылку или свяжитесь с организатором.',
  deadline: 'Срок приёма ответов завершился. Пожалуйста, свяжитесь с организатором.',
  limit: 'В вашем приглашении предусмотрено меньше мест. Уточните количество сопровождающих у организатора.',
  duplicate: 'Имена гостей совпадают. Если это разные люди, добавьте уточнение к имени.',
  revisions: 'Исчерпан лимит изменений ответа. Пожалуйста, свяжитесь с организатором.',
  busy: 'Сервис занят. Повторите отправку чуть позже или свяжитесь с организатором.',
  server: 'Сохранение ответа не подтверждено. Повторите отправку чуть позже или свяжитесь с организатором.',
});

const RSVP_ERRORS_EN = Object.freeze({
  invalid: "Please check the form and send your RSVP again.",
  invite: "This invitation is invalid. Check your personal link or contact the organiser.",
  deadline: "The RSVP deadline has passed. Please contact the organiser.",
  limit: "Your invitation has fewer places available. Please check with the organiser.",
  duplicate: "Two guests have the same name. If they are different people, add a detail to tell them apart.",
  revisions: "You’ve reached the limit for RSVP changes. Please contact the organiser.",
  busy: "The service is busy. Please try again later or contact the organiser.",
  server: "We couldn’t confirm that your RSVP was saved. Please try again later or contact the organiser.",
});

class RsvpError extends Error {}

function doGet() {
  const siteUrl = readSiteUrl_(PropertiesService.getScriptProperties().getProperty('SITE_URL'));
  return resultPage_(false, 'Откройте сайт-приглашение, чтобы отправить ответ.', siteUrl);
}

function doPost(event) {
  const language = event?.parameters?.lang?.length === 1 && event.parameters.lang[0] === 'en' ? 'en' : 'ru';
  let siteUrl = '';
  try {
    const properties = PropertiesService.getScriptProperties().getProperties();
    siteUrl = readSiteUrl_(properties.SITE_URL);
    const deadline = parseMoscowDate_(properties.RSVP_DEADLINE);
    if (!siteUrl || !deadline || !properties.SPREADSHEET_ID || !['true', 'false'].includes(properties.ALLOW_CHILDREN)) {
      throw new Error('Invalid settings');
    }
    const allowChildren = properties.ALLOW_CHILDREN === 'true';
    const answer = readAnswer_(event, allowChildren);
    saveAnswer_(properties.SPREADSHEET_ID, deadline, answer, allowChildren);
    const attendanceNotes = language === 'en' ? {
      yes: 'We can’t wait to see you at the wedding! ',
      no: 'Thank you for letting us know. We hope to see you another time! ',
    } : {
      yes: 'Мы с нетерпением ждём нашей встречи и уже готовим для вас места за праздничным столом. ',
      no: 'Спасибо, что сообщили. Будем рады увидеться с вами в другой день! ',
    };
    const changeNote = language === 'en'
      ? (answer.personal ? 'To change your RSVP, reopen your original invitation link.' : 'The organisers have received your RSVP. Please contact them if your plans change.')
      : (answer.personal ? 'Чтобы изменить ответ, снова откройте исходную персональную ссылку.' : 'Ваш ответ передан организаторам. Если планы изменятся, свяжитесь с ними.');
    return resultPage_(true, (attendanceNotes[answer.status] || '') + changeNote, siteUrl, language);
  } catch (error) {
    const errors = language === 'en' ? RSVP_ERRORS_EN : RSVP_ERRORS;
    return resultPage_(false, errors[error instanceof RsvpError ? error.message : 'server'], siteUrl, language);
  }
}

function readSiteUrl_(value) {
  return typeof value === 'string' && /^https:\/\/[a-z\d][a-z\d-]*(?:\.[a-z\d][a-z\d-]*)+\/(?:[A-Za-z\d_-]+\/)*$/.test(value) ? value : '';
}

function parseMoscowDate_(value) {
  const parts = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?\+03:00$/.exec(value || '');
  if (!parts) return null;
  const localTime = parts[1] + ':' + (parts[2] || '00');
  const moscowAsUtc = Date.parse(localTime + 'Z');
  return Number.isFinite(moscowAsUtc) && new Date(moscowAsUtc).toISOString().slice(0, 19) === localTime
    ? new Date(moscowAsUtc - 3 * 60 * 60 * 1000) : null;
}

function readAnswer_(event, allowChildren) {
  const data = event && event.postData;
  if (!data || event.queryString || data.length > 32768 ||
      !/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(data.type || '')) {
    throw new RsvpError('invalid');
  }
  const fields = event.parameters || {};
  const token = readField_(fields, 'invite', true);
  if (token && !/^[A-Za-z0-9_-]{22,64}$/.test(token)) throw new RsvpError('invite');
  const requestId = readField_(fields, 'requestId').toLowerCase();
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(requestId)) {
    throw new RsvpError('invalid');
  }
  const status = readField_(fields, 'status');
  if (!['yes', 'no', 'undecided'].includes(status)) throw new RsvpError('invalid');
  const respondent = readName_(readField_(fields, 'respondentName'));
  const rawComment = readField_(fields, 'comment', true);
  if (rawComment.length > 500) throw new RsvpError('invalid');
  const comment = rawComment.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  const companions = status === 'yes' ? readCompanions_(fields, allowChildren, respondent, Boolean(token)) : [];
  const hash = token ? hashToken_(token) : 'rsvp:' + requestId;
  const preferences = status === 'yes' ? readPreferences_(fields) : { menu: '', bar: '' };
  return { hash, personal: Boolean(token), requestId, status, respondent, companions, comment, ...preferences };
}

function readPreferences_(fields) {
  const menu = readField_(fields, 'menuPreference', true);
  const bar = fields.barPreference ?? [];
  if ((menu && !MENU_OPTIONS.has(menu)) || !Array.isArray(bar) || bar.length > BAR_OPTIONS.size ||
      bar.some((value) => !BAR_OPTIONS.has(value)) || new Set(bar).size !== bar.length) {
    throw new RsvpError('invalid');
  }
  return { menu: MENU_OPTIONS.get(menu) || '', bar: bar.map((value) => BAR_OPTIONS.get(value)).join(', ') };
}

function hashToken_(token) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token, Utilities.Charset.UTF_8);
  return digest.map((byte) => (byte & 255).toString(16).padStart(2, '0')).join('');
}

function readField_(fields, key, optional) {
  const values = fields[key];
  if (values === undefined && optional) return '';
  if (!Array.isArray(values) || values.length !== 1 || typeof values[0] !== 'string') {
    throw new RsvpError('invalid');
  }
  return values[0];
}

function readName_(value) {
  if (typeof value !== 'string' || value.length > 100) throw new RsvpError('invalid');
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (name.length < 2 || /[\p{Cc}\p{Cf}]/u.test(name)) throw new RsvpError('invalid');
  return name;
}

function readCompanions_(fields, allowChildren, respondent, personal) {
  const names = fields.companionName || [];
  const categories = fields.companionCategory || [];
  if (!Array.isArray(names) || !Array.isArray(categories) ||
      (categories.length && (!allowChildren || categories.length !== names.length))) {
    throw new RsvpError('invalid');
  }
  if (personal && readField_(fields, 'party') !== (names.length ? 'with' : 'solo')) {
    throw new RsvpError('invalid');
  }
  if (names.length > 4) throw new RsvpError('limit');
  const used = new Set([respondent.toLocaleLowerCase('ru-RU')]);
  return names.map((value, index) => {
    const name = readName_(value);
    const key = name.toLocaleLowerCase('ru-RU');
    if (used.has(key)) throw new RsvpError('duplicate');
    used.add(key);
    const category = categories.length ? categories[index] : '';
    if (!['', 'adult', 'child'].includes(category)) throw new RsvpError('invalid');
    return category ? { name, category } : { name };
  });
}

function saveAnswer_(sheetId, deadline, answer, allowChildren) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new RsvpError('busy');
  try {
    const workbook = SpreadsheetApp.openById(sheetId);
    if (answer.personal) {
      const invites = readSheet_(workbook, 'Invites', INVITE_HEADERS);
      const inviteRow = findRow_(invites, answer.hash);
      if (!inviteRow) throw new RsvpError('invite');
      const [, , limit, active] = invites.getRange(inviteRow, 1, 1, INVITE_HEADERS.length).getValues()[0];
      if (active !== true) throw new RsvpError('invite');
      if (!Number.isInteger(limit) || limit < 0 || limit > 8) throw new Error('Invalid invite limit');
      if (answer.companions.length > limit) throw new RsvpError('limit');
    }

    const responses = readSheet_(workbook, 'Responses', RESPONSE_HEADERS);
    const row = findRow_(responses, answer.hash);
    if (row && !answer.personal) return;
    const prior = row ? responses.getRange(row, 10, 1, 2).getValues()[0] : ['', ''];
    const processed = prior[1] ? JSON.parse(prior[1]) : prior[0] ? [prior[0]] : [];
    if (!Array.isArray(processed)) throw new Error('Invalid response history');
    if (processed.includes(answer.requestId)) return;
    const now = new Date();
    if (now > deadline) throw new RsvpError('deadline');
    if (processed.length >= 1000) throw new RsvpError('revisions');
    processed.push(answer.requestId);

    const total = answer.status === 'yes' ? 1 + answer.companions.length : 0;
    const children = answer.companions.filter((companion) => companion.category === 'child').length;
    const values = [answer.hash, now, answer.status, sheetText_(answer.respondent), JSON.stringify(answer.companions),
      allowChildren ? total - children : '', allowChildren ? children : '', total,
      sheetText_(answer.comment), answer.requestId, JSON.stringify(processed), answer.menu, answer.bar];
    if (row) responses.getRange(row, 1, 1, RESPONSE_HEADERS.length).setValues([values]);
    else responses.appendRow(values);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function readSheet_(workbook, name, headers) {
  const sheet = workbook.getSheetByName(name);
  if (!sheet) throw new Error('Missing sheet');
  const actual = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  if (headers.some((key, index) => key !== actual[index])) throw new Error('Invalid headers');
  return sheet;
}

function findRow_(sheet, hash) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const matches = sheet.getRange(2, 1, last - 1, 1).createTextFinder(hash).matchEntireCell(true).matchCase(true).findAll();
  if (matches.length > 1) throw new Error('Duplicate key in sheet');
  return matches.length ? matches[0].getRow() : 0;
}

function sheetText_(value) {
  return /^[\s\p{Cc}\p{Cf}]*[=+\-@']/u.test(value) ? "'" + value : value;
}

function escapeHtml_(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function resultPage_(ok, message, siteUrl, language = 'ru') {
  const english = language === 'en';
  const title = english
    ? (ok ? 'Thank you! Your RSVP has been saved' : 'Wedding RSVP')
    : (ok ? 'Спасибо! Ваш ответ сохранён' : 'Ответ на приглашение');
  const returnLabel = english ? 'Return to the invitation' : 'Вернуться к приглашению';
  const link = siteUrl ? '<a target="_top" rel="noreferrer" referrerpolicy="no-referrer" href="' +
    escapeHtml_(siteUrl + (english ? '?lang=en' : '')) + '">' + returnLabel + '</a>' : '';
  return HtmlService.createHtmlOutput(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html{color-scheme:light}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;
    padding:1.25rem;background:#650e28;color:#501D2D;font:1rem/1.6 system-ui,sans-serif}
    main{max-width:38rem;width:100%;padding:clamp(1.5rem,5vw,3rem);background:#F7F0E2;border:1px solid #BBA37D;text-align:center}
    h1{margin:0 0 1rem;font:normal clamp(2rem,7vw,3.75rem)/1.04 Georgia,serif}p{margin:0;color:#2B2425}
    a{display:inline-flex;min-height:44px;align-items:center;margin-top:1.4rem;padding:.65rem 1rem;background:#501D2D;color:#F8F3EB;text-decoration:none}
    a:focus-visible{outline:2px solid #501D2D;outline-offset:3px}.sealed{position:relative;padding-top:5rem;background:linear-gradient(154deg,transparent 49%,#bba37d 50%,transparent 51%) left top/50% 3rem no-repeat,linear-gradient(206deg,transparent 49%,#bba37d 50%,transparent 51%) right top/50% 3rem no-repeat,#f7f0e2}
.sealed::before{content:'${english ? 'S · S' : 'С · С'}';position:absolute;top:1.55rem;left:calc(50% - 1.5rem);width:3rem;line-height:3rem;border-radius:50%;background:#650e28;color:#f7f0e2;box-shadow:inset 0 0 0 3px #83324b;font-family:Georgia,serif}
@media(prefers-reduced-motion:no-preference){.sealed::before{animation:stamp .65s both}@keyframes stamp{from{opacity:0;transform:scale(1.35) rotate(-12deg)}to{opacity:1;transform:scale(1)}}}
</style></head>
    <body><main class="${ok ? 'sealed' : ''}"><h1>${title}</h1><p>${escapeHtml_(message)}</p>${link}</main></body></html>`)
    .setTitle(title).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
