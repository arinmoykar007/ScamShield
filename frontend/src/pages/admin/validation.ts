export const fields: Record<string, string[]> = {
  Rule: ['Category', 'Condition', 'Weight', 'Explanation', 'Recommendation'],
  Lesson: ['Difficulty', 'Language', 'Minutes', 'Objectives', 'Content', 'Recommendation'],
  Quiz: ['Difficulty', 'Question', 'Answers', 'Correct', 'Feedback'],
  Scenario: ['Input', 'Classification', 'Indicators', 'Feedback'],
};
export function validateEditor(kind: string, name: string, f: Record<string, string>) {
  if (!name.trim() || fields[kind].some((k) => !f[k]?.trim()))
    return 'Complete every required field.';
  if (kind === 'Rule' && !/^([1-9][0-9]?|100)$/.test(f.Weight))
    return 'Use a whole number from 1 to 100.';
  if (kind === 'Lesson' && !/^[1-9]\d{0,2}$/.test(f.Minutes)) return 'Enter a valid reading time.';
  if (kind === 'Quiz') {
    const a = f.Answers.trim()
      .split('\n')
      .map((s) => s.trim().toLowerCase());
    if (
      a.length < 2 ||
      a.includes('') ||
      new Set(a).size !== a.length ||
      !/^\d+$/.test(f.Correct) ||
      Number(f.Correct) < 1 ||
      Number(f.Correct) > a.length
    )
      return 'Enter distinct answers and a valid correct answer number.';
  }
  return '';
}
