import { translations } from './i18n.ts'

export const nameLimit = 100
export const commentLimit = 500

export type Status = 'yes' | 'no' | 'undecided'
export type Category = '' | 'adult' | 'child'
export type Companion = { name: string; category: Category }

function normalizeName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export type NameProblem = 'missingName' | 'invalidName' | 'duplicateName'

export function nameProblems(respondent: string, companions: Companion[]): (NameProblem | '')[] {
  const names = [respondent, ...companions.map(({ name }) => name)].map(normalizeName)
  const used = new Set<string>()
  return names.map((name) => {
    const key = name.toLocaleLowerCase('ru-RU')
    if (name.length < 2) return 'missingName'
    if (name.length > nameLimit || /[\p{Cc}\p{Cf}]/u.test(name)) return 'invalidName'
    if (used.has(key)) return 'duplicateName'
    used.add(key)
    return ''
  })
}

export function validateNames(respondent: string, companions: Companion[]) {
  return nameProblems(respondent, companions).map(problem => problem ? translations.ru[problem] : '')
}
