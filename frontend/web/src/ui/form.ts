/** Whether every parsed field holds a real number or date. */
function hasAllValues(input: object): boolean {
    return Object.values(input).every(
        (value) => !Number.isNaN(value instanceof Date ? value.getTime() : value),
    );
}

export { hasAllValues };
