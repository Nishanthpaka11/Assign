/**
 * Evaluates whether a question should be shown based on rules and current answers.
 * @param {Object} rules - The conditional rules object { logic: 'AND'|'OR', conditions: [] }
 * @param {Object} answers - The current answers object { questionKey: value }
 * @returns {boolean} - True if the question should be shown
 */
export const shouldShowQuestion = (rules, answers) => {
    if (!rules || !rules.conditions || rules.conditions.length === 0) {
        return true;
    }

    const { logic, conditions } = rules;

    const results = conditions.map(condition => {
        const { questionKey, operator, value } = condition;
        const answer = answers[questionKey];

        // Handle missing answer (treat as not matching, unless checking for empty?)
        // For simplicity, if answer is undefined, condition is false (unless operator is specific)
        if (answer === undefined || answer === null) return false;

        switch (operator) {
            case 'equals':
                return answer == value; // Loose equality for string/number match
            case 'notEquals':
                return answer != value;
            case 'contains':
                return String(answer).toLowerCase().includes(String(value).toLowerCase());
            default:
                return false;
        }
    });

    if (logic === 'OR') {
        return results.some(r => r === true);
    } else {
        // Default to AND
        return results.every(r => r === true);
    }
};
