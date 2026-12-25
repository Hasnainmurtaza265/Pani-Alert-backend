export const calculateLeakImpact = (rateLitersPerHour, durationHours) => {
    const hourly = Number(rateLitersPerHour) * 1;
    const totalForDuration = Number(rateLitersPerHour) * Number(durationHours);
    const daily = hourly * 24;
    const monthly = daily * 30;

    return {
        methodology: 'Water Loss = Leakage Rate × Time (Estimate only)',
        isEstimate: true,
        inputs: { rateLitersPerHour, durationHours },
        results: {
            hourlyLossLiters: Number(hourly.toFixed(2)),
            durationLossLiters: Number(totalForDuration.toFixed(2)),
            dailyLossLiters: Number(daily.toFixed(2)),
            monthlyLossLiters: Number(monthly.toFixed(2)),
            monthlyLossCubicMeters: Number((monthly / 1000).toFixed(2)),
        },
    };
};