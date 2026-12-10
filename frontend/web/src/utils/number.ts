function formatUSD(value: number): string {
    if (isNaN(value)) {
        return '';
    }

    const displayValue = Math.abs(value).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    if (value >= 0) {
        return `$${displayValue}`;
    }

    return `-$${displayValue}`;
}

function formatPercent(fraction: number): string {
    return fraction.toLocaleString('en-US', { style: 'percent', maximumFractionDigits: 2 });
}

function round(value: number, precision: number): number {
    const factor = Math.pow(10, precision);

    return Math.round(value * factor) / factor;
}

export { formatPercent, formatUSD, round };
