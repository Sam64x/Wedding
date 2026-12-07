import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { validateNames } from '../src/rsvp-validation.ts'

const backend = readFileSync(new URL('../backend/Code.gs', import.meta.url), 'utf8')
const token = randomBytes(24).toString('base64url')
const hash = createHash('sha256').update(token).digest('hex')
const returnUrl = 'https://owner.github.io/wedding/'
const success = /Спасибо! Ваш ответ сохранён/

function fixture({ limit = 2, active = true, allowChildren = false, deadline = '2099-01-01T22:00+03:00', failure = false, busy = false } = {}) {
  const headers = (name) => readFileSync(new URL(`../backend/${name}.tsv`, import.meta.url), 'utf8').trim().split('\t')
  const invites = [headers('Invites'), [hash, '', limit, active]]
  const responses = [headers('Responses')]
  let locked = false
  let writes = 0

  function sheet(rows) {
    return {
      getLastRow: () => rows.length,
      getRange(row, column, height, width) {
        return {
          getValues: () => rows.slice(row - 1, row - 1 + height).map((cells) => cells.slice(column - 1, column - 1 + width)),
          setValues([values]) {
            assert.ok(locked)
            rows[row - 1] = values
            writes++
          },
          createTextFinder(value) {
            return {
              matchEntireCell: () => ({ matchCase: () => ({
                findAll: () => rows.slice(row - 1, row - 1 + height).flatMap((cells, index) => cells[column - 1] === value
                  ? [{ getRow: () => row + index }] : []),
              }) }),
            }
          },
        }
      },
      appendRow(values) {
        assert.ok(locked)
        if (failure) throw new Error('test server failure')
        rows.push(values)
        writes++
      },
    }
  }

  const properties = { SITE_URL: returnUrl, RSVP_DEADLINE: deadline, SPREADSHEET_ID: 'test', ALLOW_CHILDREN: String(allowChildren) }
  const app = runInNewContext(`${backend}\n;({ doGet, doPost, sheetText_, readSiteUrl_ })`, {
    PropertiesService: { getScriptProperties: () => ({ getProperties: () => properties, getProperty: (key) => properties[key] }) },
    Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (algorithm, value, encoding) => Array.from(createHash(algorithm).update(value, encoding).digest()) },
    LockService: { getScriptLock: () => ({ tryLock: () => { locked = !busy; return locked }, releaseLock: () => { locked = false } }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: (name) => sheet(name === 'Invites' ? invites : responses) }), flush: () => assert.ok(locked) },
    HtmlService: { createHtmlOutput: (html) => ({ html, setTitle() { return this }, addMetaTag() { return this } }) },
  })

  function post(values = {}, queryString = '') {
    const defaults = { invite: [token], requestId: [randomUUID()], respondentName: ['Гость Тестов'], status: ['yes'], party: ['solo'] }
    const parameters = { ...defaults, ...values }
    return app.doPost({ parameters, queryString, postData: { length: 150, type: 'application/x-www-form-urlencoded' } }).html
  }
  return { app, post, responses, writes: () => writes, locked: () => locked }
}

test('проверка имён на клиенте', () => {
  assert.deepEqual(validateNames('Анна Орлова', [{ name: 'Иван Орлов', category: '' }]), ['', ''])
  assert.match(validateNames('Анна Орлова', [{ name: ' АННА   ОРЛОВА ', category: '' }])[1], /уже указано/)
  assert.match(validateNames('   ', [])[0], /Укажите/)
})

test('общая ссылка принимает больше восьми гостей и каждая новая отправка добавляет строку', () => {
  const { post, responses, writes } = fixture({ limit: 0, active: false })
  const requestId = randomUUID()
  const values = {
    invite: undefined,
    party: undefined,
    requestId: [requestId],
    companionName: Array.from({ length: 12 }, (_, index) => `Гость Проверки ${index + 1}`),
  }
  assert.match(post(values), success)
  assert.match(post(values), success)
  assert.equal(writes(), 1)
  assert.equal(responses[1][7], 13)
  assert.equal(JSON.parse(responses[1][4]).length, 12)
  assert.match(post({ invite: undefined, party: undefined }), success)
  assert.equal(writes(), 2)
  assert.equal(responses[2][7], 1)
  assert.match(fixture({ deadline: '2020-01-01T23:59+03:00' }).post(values), /завершился/)
})

test('гость приходит один, учитывается один человек и серверное время', () => {
  const { post, responses } = fixture({ limit: 0 })
  const html = post()
  assert.match(html, success)
  assert.match(html, /href="https:\/\/owner.github.io\/wedding\/"/)
  assert.ok(!html.includes(token) && !html.includes('Гость Тестов'))
  assert.equal(responses[1][1].toISOString().slice(0, 10), new Date().toISOString().slice(0, 10))
  assert.equal(responses[1][4], '[]')
  assert.equal(responses[1][7], 1)
})

test('английская анкета возвращает локализованные подтверждение, ошибку и ссылку', () => {
  const { post, writes } = fixture()
  const html = post({ lang: ['en'] })
  assert.match(html, /<html lang="en">/)
  assert.match(html, /Thank you! Your RSVP has been saved/)
  assert.ok(html.includes('href="' + returnUrl + '?lang=en"'))
  assert.match(post({ lang: ['en'], status: ['invalid'] }), /Please check the form and send your RSVP again/)
  assert.equal(writes(), 1)
})

test('несколько сопровождающих, категории и итоговый состав', () => {
  const { post, responses } = fixture({ allowChildren: true })
  assert.match(post({ party: ['with'], companionName: ['  Гость   Второй ', 'Гость Третий'], companionCategory: ['', 'child'] }), success)
  assert.equal(responses[1][4], '[{"name":"Гость Второй"},{"name":"Гость Третий","category":"child"}]')
  assert.equal(responses[1][5], 2)
  assert.equal(responses[1][6], 1)
  assert.equal(responses[1][7], 3)
})

test('отсутствие необязательных категорий допустимо, частичный список отклоняется', () => {
  const { post, responses, writes } = fixture({ allowChildren: true })
  const party = { party: ['with'], companionName: ['Мария Соколова', 'Павел Соколов'] }
  assert.match(post(party), success)
  assert.equal(responses[1][4], '[{"name":"Мария Соколова"},{"name":"Павел Соколов"}]')
  assert.doesNotMatch(post({ ...party, companionCategory: ['child'] }), success)
  assert.equal(writes(), 1)
})

test('отказ и неопределённость очищают сопровождающих и сохраняют разные статусы', () => {
  for (const status of ['no', 'undecided']) {
    const { post, responses } = fixture()
    assert.match(post({ status: [status], party: ['with'], companionName: ['Старое Имя'] }), success)
    assert.equal(responses[1][2], status)
    assert.equal(responses[1][4], '[]')
    assert.equal(responses[1][7], 0)
  }
})

test('превышение индивидуального лимита и неверная категория не записываются', () => {
  const { post, responses } = fixture({ limit: 1 })
  assert.match(post({ party: ['with'], companionName: ['Гость Второй', 'Гость Третий'] }), /меньше мест/)
  assert.doesNotMatch(post({ party: ['with'], companionName: ['Гость Второй'], companionCategory: ['child'] }), success)
  assert.equal(responses.length, 1)
})

test('неизвестный и отключённый токен, истёкший и некорректный дедлайн', () => {
  assert.match(fixture().post({ invite: ['a'.repeat(32)] }), /недействительно/)
  assert.match(fixture({ active: false }).post(), /недействительно/)
  assert.match(fixture({ deadline: '2020-01-01T23:59+03:00' }).post(), /завершился/)
  assert.match(fixture({ deadline: '2099-02-31T23:59+03:00' }).post(), /не подтверждено/)
})

test('пустые и повторные имена, лишние статусы и слишком длинный комментарий', () => {
  const { post, responses } = fixture()
  assert.doesNotMatch(post({ respondentName: ['  '] }), success)
  assert.match(post({ party: ['with'], companionName: [' гость  Тестов '] }), /совпадают/)
  assert.doesNotMatch(post({ status: ['pending'] }), success)
  assert.doesNotMatch(post({ status: ['yes', 'no'] }), success)
  assert.doesNotMatch(post({ comment: ['a'.repeat(501)] }), success)
  assert.equal(responses.length, 1)
})

test('обновление одной строки и ретраи текущего и более раннего POST', () => {
  const { post, responses, writes } = fixture()
  const first = randomUUID()
  const second = randomUUID()
  assert.match(post({ requestId: [first] }), success)
  assert.match(post({ requestId: [second], status: ['no'] }), success)
  assert.match(post({ requestId: [second], status: ['no'] }), success)
  assert.match(post({ requestId: [first] }), success)
  assert.equal(responses.length, 2)
  assert.equal(responses[1][2], 'no')
  assert.equal(writes(), 2)
})

test('предпочтения по меню и бару сохраняются и очищаются при отказе', () => {
  const { post, responses } = fixture()
  assert.match(post({ menuPreference: ['vegetarian'], barPreference: ['wine', 'non-alcoholic'] }), success)
  assert.deepEqual([...responses[1].slice(11)], ['Вегетарианское', 'Вино, Безалкогольные напитки'])
  assert.match(post({ status: ['no'], menuPreference: ['meat'], barPreference: ['champagne'] }), success)
  assert.deepEqual([...responses[1].slice(11)], ['', ''])
})

test('неизвестные и повторяющиеся предпочтения не записываются', () => {
  const { post, responses } = fixture()
  assert.match(post({ menuPreference: ['other'] }), /Проверьте поля/)
  assert.match(post({ barPreference: ['other'] }), /Проверьте поля/)
  assert.match(post({ barPreference: ['wine', 'wine'] }), /Проверьте поля/)
  assert.equal(responses.length, 1)
})

test('ошибка записи, занятая блокировка и фиксированный адрес возврата', () => {
  const { post, locked, app } = fixture({ failure: true })
  assert.match(post(), /не подтверждено/)
  assert.equal(locked(), false)
  assert.match(fixture({ busy: true }).post(), /Сервис занят/)
  assert.match(post({}, 'returnUrl=https://example.com/'), /Проверьте поля/)
  assert.equal(app.readSiteUrl_('https://owner.github.io/wedding/?redirect=x'), '')
  assert.doesNotMatch(app.doGet().html, success)
})

test('текст с формулами и HTML остаётся текстом в таблице', () => {
  const { post, responses, app } = fixture()
  const html = post({ respondentName: ['+Гость Тестов'], comment: ['  =123<script>'] })
  assert.match(html, success)
  assert.doesNotMatch(html, /<script>/)
  assert.equal(responses[1][3], "'+Гость Тестов")
  assert.equal(responses[1][8], "'=123<script>")
  for (const value of ['=1', '\t+1', '\n-1', ' \u200b@name']) assert.equal(app.sheetText_(value), `'${value}`)
})
