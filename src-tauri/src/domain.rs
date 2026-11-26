use serde::{Deserialize, Serialize};

pub const ZAKAT_RATE: f64 = 0.025;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetInput {
    pub label: String,
    pub value: f64,
    pub nisab_value: f64,
    pub hawl_complete: bool,
    pub debt: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetResult {
    pub label: String,
    pub net_value: f64,
    pub eligible: bool,
    pub zakat: f64,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalculationResult {
    pub items: Vec<AssetResult>,
    pub total_zakat: f64,
    pub total_eligible_value: f64,
}

pub fn calculate(inputs: Vec<AssetInput>) -> CalculationResult {
    let items: Vec<AssetResult> = inputs.into_iter().map(|item| {
        let value = if item.value.is_finite() { item.value.max(0.0) } else { 0.0 };
        let debt = if item.debt.is_finite() { item.debt.max(0.0) } else { 0.0 };
        let net = (value - debt).max(0.0);
        let reached = item.nisab_value.is_finite()
            && item.nisab_value > 0.0
            && net >= item.nisab_value;
        let eligible = reached && item.hawl_complete;
        let reason = if !reached {
            "لم يبلغ صافي المال النصاب المحدد لهذا النوع"
        } else if !item.hawl_complete {
            "بلغ النصاب، لكن لم يكتمل الحول القمري"
        } else {
            "اكتمل النصاب والحول"
        };
        AssetResult {
            label: item.label,
            net_value: net,
            eligible,
            zakat: if eligible { net * ZAKAT_RATE } else { 0.0 },
            reason: reason.to_string(),
        }
    }).collect();

    let total_zakat = items.iter().map(|x| x.zakat).sum();
    let total_eligible_value = items.iter()
        .filter(|x| x.eligible)
        .map(|x| x.net_value)
        .sum();

    CalculationResult { items, total_zakat, total_eligible_value }
}


#[cfg(test)]
mod tests {
    use super::*;

    fn asset(value: f64, nisab: f64, hawl: bool, debt: f64) -> AssetInput {
        AssetInput {
            label: "اختبار".to_string(),
            value,
            nisab_value: nisab,
            hawl_complete: hawl,
            debt,
        }
    }

    #[test]
    fn below_nisab_has_no_zakat() {
        let result = calculate(vec![asset(9_999.0, 10_000.0, true, 0.0)]);
        assert_eq!(result.total_zakat, 0.0);
    }

    #[test]
    fn exactly_at_nisab_and_hawl_pays_two_point_five_percent() {
        let result = calculate(vec![asset(10_000.0, 10_000.0, true, 0.0)]);
        assert!((result.total_zakat - 250.0).abs() < 0.000_001);
    }

    #[test]
    fn incomplete_hawl_means_no_zakat_in_this_model() {
        let result = calculate(vec![asset(20_000.0, 10_000.0, false, 0.0)]);
        assert_eq!(result.total_zakat, 0.0);
    }

    #[test]
    fn entered_debt_reduces_net_amount() {
        let result = calculate(vec![asset(12_000.0, 10_000.0, true, 3_000.0)]);
        assert_eq!(result.items[0].net_value, 9_000.0);
        assert_eq!(result.total_zakat, 0.0);
    }
}
