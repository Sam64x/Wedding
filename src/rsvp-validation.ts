export const nameLimit = 100
export const commentLimit = 500

export type Status = 'yes' | 'no' | 'undecided'
export type Category = '' | 'adult' | 'child'
export type Companion = { name: string; category: Category }

function normalizeName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export function validateNames(respondent: string, companions: Companion[]) {
  const names = [respondent, ...companions.map(({ name }) => name)].map(normalizeName)
  const used = new Set<string>()
  return names.map((name) => {
    const key = name.toLocaleLowerCase('ru-RU')
    if (name.length < 2) return 'Укажите имя и фамилию.'
    if (name.length > nameLimit || /[\p{Cc}\p{Cf}]/u.test(name)) return 'Проверьте длину и символы в имени.'
    if (used.has(key)) return 'Это имя уже указано. Если имена совпадают, добавьте уточнение.'
    used.add(key)
    return ''
  })
}
