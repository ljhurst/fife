interface Maximize401kInput {
    annualSalary: number;
    annualContributionLimit: number;
    contributionsSoFar: number;
    paychecksPerYear: number;
    paychecksRemaining: number;
}

interface Maximize401kBreakdown {
    remainingContribution: number;
    contributionPerPaycheck: number;
    salaryPerPaycheck: number;
    rawPercentage: number;
    ceiledPercentage: number;
    totalWithCeiledPercent: number;
}

function calculateMaximize401k(input: Maximize401kInput): Maximize401kBreakdown {
    const {
        annualSalary,
        annualContributionLimit,
        contributionsSoFar,
        paychecksPerYear,
        paychecksRemaining,
    } = input;

    const remainingContribution = annualContributionLimit - contributionsSoFar;
    const contributionPerPaycheck = remainingContribution / paychecksRemaining;
    const salaryPerPaycheck = annualSalary / paychecksPerYear;
    const rawPercentage = (contributionPerPaycheck / salaryPerPaycheck) * 100;
    const ceiledPercentage = Math.ceil(rawPercentage);
    const totalWithCeiledPercent =
        contributionsSoFar + (ceiledPercentage / 100) * salaryPerPaycheck * paychecksRemaining;

    return {
        remainingContribution,
        contributionPerPaycheck,
        salaryPerPaycheck,
        rawPercentage,
        ceiledPercentage,
        totalWithCeiledPercent,
    };
}

export { calculateMaximize401k };
export type { Maximize401kBreakdown, Maximize401kInput };
