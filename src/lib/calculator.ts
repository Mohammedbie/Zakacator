export type AssetKind = "cash" | "property" | "gold" | "silver";

export interface AssetInput {
  kind: AssetKind;
  label: string;
  value: number;
  nisabValue: number;
  hawlComplete: boolean;
  debt: number;
}

export interface AssetResult extends AssetInput {
  netValue: number;
  eligible: boolean;
  zakat: number;
  reason: string;
}

export interface CalculationResult {
  items: AssetResult[];
  totalZakat: number;
  totalEligibleValue: number;
}

export const ZAKAT_RATE = 0.025;
export const GOLD_NISAB_GRAMS = 85;
export const SILVER_NISAB_GRAMS = 595;

export function calculateZakat(assets: AssetInput[]): CalculationResult {
  const items = assets.map((asset): AssetResult => {
    const safeValue = Math.max(0, Number.isFinite(asset.value) ? asset.value : 0);
    const safeDebt = Math.max(0, Number.isFinite(asset.debt) ? asset.debt : 0);
    const netValue = Math.max(0, safeValue - safeDebt);
    const reachedNisab = netValue >= asset.nisabValue && asset.nisabValue > 0;
    const eligible = reachedNisab && asset.hawlComplete;
    const reason = !reachedNisab
      ? "لم يبلغ صافي المال النصاب المحدد لهذا النوع"
      : !asset.hawlComplete
        ? "بلغ النصاب، لكن لم يكتمل الحول القمري"
        : "اكتمل النصاب والحول";
    return {
      ...asset,
      value: safeValue,
      debt: safeDebt,
      netValue,
      eligible,
      zakat: eligible ? netValue * ZAKAT_RATE : 0,
      reason,
    };
  });

  return {
    items,
    totalZakat: items.reduce((sum, item) => sum + item.zakat, 0),
    totalEligibleValue: items.reduce((sum, item) => sum + (item.eligible ? item.netValue : 0), 0),
  };
}
