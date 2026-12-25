export const calculateFairnessScore = ({
  severityScore = 0,          // 0-30
  shortageHours = 0,          // hours without water
  affectedResidents = 0,
  communityAgreementPct = 0,  // 0-100
  hoursSinceLastSupply = 0,
  vulnerabilityFactor = 0,    // 0-10
}) => {
  const sSeverity = Math.min(30, severityScore);
  const sDuration = Math.min(20, (shortageHours / 72) * 20);
  const sPopulation = Math.min(20, (affectedResidents / 500) * 20);
  const sVerification = Math.min(15, (communityAgreementPct / 100) * 15);
  const sRecency = Math.min(10, (hoursSinceLastSupply / 96) * 10);
  const sVulnerability = Math.min(5, vulnerabilityFactor);

  const total = Number((sSeverity + sDuration + sPopulation + sVerification + sRecency + sVulnerability).toFixed(1));

  return {
    priorityScore: total,
    requiresHumanApproval: true,
    breakdown: {
      severity: sSeverity,
      shortageDuration: Number(sDuration.toFixed(1)),
      affectedResidents: Number(sPopulation.toFixed(1)),
      communityVerification: Number(sVerification.toFixed(1)),
      timeSinceLastSupply: Number(sRecency.toFixed(1)),
      vulnerabilityIndicator: sVulnerability,
    },
  };
};