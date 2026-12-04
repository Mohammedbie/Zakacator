use serde::{Deserialize, Serialize};

const GOLD_NISAB_GRAMS: i64 = 85;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AssetKind {
    Cash,
    Property,
    Gold,
    Silver,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetInput {
    pub kind: AssetKind,
    pub label: String,
    pub value: String,
    pub nisab_value: String,
    pub hawl_complete: bool,
    pub debt: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetResult {
    pub label: String,
    pub net_value_minor: String,
    pub nisab_minor: Option<String>,
    pub eligible: bool,
    pub zakat_minor: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalculationResult {
    pub items: Vec<AssetResult>,
    pub total_zakat_minor: String,
    pub total_eligible_value_minor: String,
}

#[derive(Debug)]
pub enum CalculationError {
    InvalidAmount { label: String, field: &'static str },
    CalculationOverflow,
}

impl CalculationError {
    pub fn message(self) -> String {
        match self {
            Self::InvalidAmount { label, field } => format!(
                "قيمة {field} غير صالحة في بند «{label}». أدخل رقمًا موجبًا حتى منزلتين عشريتين."
            ),
            Self::CalculationOverflow => {
                "تعذر إكمال الحساب بسبب تجاوز الحد الرقمي المسموح.".to_string()
            }
        }
    }
}

fn parse_minor_units(
    value: &str,
    label: &str,
    field: &'static str,
) -> Result<i64, CalculationError> {
    let invalid = || CalculationError::InvalidAmount {
        label: label.to_string(),
        field,
    };
    let normalized = value.trim().replace(',', "");
    if normalized.is_empty() {
        return Ok(0);
    }
    if normalized.starts_with('-') || normalized.starts_with('+') {
        return Err(invalid());
    }
    let mut parts = normalized.split('.');
    let whole = parts.next().ok_or_else(invalid)?;
    let fractional = parts.next().unwrap_or("");
    if parts.next().is_some()
        || (whole.is_empty() && fractional.is_empty())
        || !whole.bytes().all(|byte| byte.is_ascii_digit())
        || !fractional.bytes().all(|byte| byte.is_ascii_digit())
        || fractional.len() > 2
    {
        return Err(invalid());
    }

    let whole = if whole.is_empty() { "0" } else { whole };
    let whole_minor = whole
        .parse::<i64>()
        .ok()
        .and_then(|amount| amount.checked_mul(100))
        .ok_or(CalculationError::CalculationOverflow)?;
    let fractional_minor = match fractional.len() {
        0 => 0,
        1 => fractional
            .parse::<i64>()
            .map(|amount| amount * 10)
            .map_err(|_| invalid())?,
        _ => fractional.parse::<i64>().map_err(|_| invalid())?,
    };
    whole_minor
        .checked_add(fractional_minor)
        .ok_or(CalculationError::CalculationOverflow)
}

fn nisab_minor(
    kind: &AssetKind,
    manual_nisab: i64,
    gold_gram_price: i64,
) -> Result<Option<i64>, CalculationError> {
    match kind {
        AssetKind::Cash | AssetKind::Property if gold_gram_price > 0 => gold_gram_price
            .checked_mul(GOLD_NISAB_GRAMS)
            .map(Some)
            .ok_or(CalculationError::CalculationOverflow),
        AssetKind::Cash | AssetKind::Property => Ok(None),
        AssetKind::Gold | AssetKind::Silver if manual_nisab > 0 => Ok(Some(manual_nisab)),
        AssetKind::Gold | AssetKind::Silver => Ok(None),
    }
}

pub fn calculate(
    inputs: Vec<AssetInput>,
    gold_gram_price: &str,
) -> Result<CalculationResult, CalculationError> {
    let parsed_gold_price = parse_minor_units(gold_gram_price, "النصاب", "سعر جرام الذهب")?;
    let mut total_zakat_minor = 0_i64;
    let mut total_eligible_value_minor = 0_i64;
    let mut items = Vec::with_capacity(inputs.len());
    let mut cash_and_trade_minor = 0_i64;
    let mut cash_and_trade_hawl_complete = true;
    let mut has_cash_and_trade_value = false;

    for item in inputs {
        let value = parse_minor_units(&item.value, &item.label, "القيمة")?;
        let debt = parse_minor_units(&item.debt, &item.label, "الدين")?;
        let manual_nisab = parse_minor_units(&item.nisab_value, &item.label, "النصاب")?;
        let net = value.saturating_sub(debt);

        if matches!(item.kind, AssetKind::Cash | AssetKind::Property) {
            has_cash_and_trade_value |= value > 0;
            cash_and_trade_minor = cash_and_trade_minor
                .checked_add(net)
                .ok_or(CalculationError::CalculationOverflow)?;
            if value > 0 && !item.hawl_complete {
                cash_and_trade_hawl_complete = false;
            }
            continue;
        }

        let nisab = nisab_minor(&item.kind, manual_nisab, parsed_gold_price)?;
        let reached_nisab = nisab.map(|threshold| net >= threshold).unwrap_or(false);
        let eligible = reached_nisab && item.hawl_complete;
        let reason = if nisab.is_none() {
            match item.kind {
                AssetKind::Cash | AssetKind::Property => {
                    "أدخل سعر جرام الذهب عيار 21 لتحديد النصاب"
                }
                AssetKind::Gold | AssetKind::Silver => "أدخل قيمة النصاب لهذا النوع",
            }
        } else if !reached_nisab {
            "لم يبلغ صافي المال النصاب المحدد لهذا النوع"
        } else if !item.hawl_complete {
            "بلغ النصاب، لكن لم يكتمل الحول القمري"
        } else {
            "اكتمل النصاب والحول"
        };
        let zakat = if eligible { zakat_minor(net)? } else { 0 };
        if eligible {
            total_eligible_value_minor = total_eligible_value_minor
                .checked_add(net)
                .ok_or(CalculationError::CalculationOverflow)?;
        }
        total_zakat_minor = total_zakat_minor
            .checked_add(zakat)
            .ok_or(CalculationError::CalculationOverflow)?;

        items.push(AssetResult {
            label: item.label,
            net_value_minor: net.to_string(),
            nisab_minor: nisab.map(|amount| amount.to_string()),
            eligible,
            zakat_minor: zakat.to_string(),
            reason: reason.to_string(),
        });
    }

    if has_cash_and_trade_value {
        let nisab = nisab_minor(&AssetKind::Cash, 0, parsed_gold_price)?;
        let reached_nisab = nisab
            .map(|threshold| cash_and_trade_minor >= threshold)
            .unwrap_or(false);
        let eligible = reached_nisab && cash_and_trade_hawl_complete;
        let reason = if nisab.is_none() {
            "أدخل سعر جرام الذهب عيار 21 لتحديد النصاب"
        } else if !reached_nisab {
            "لم يبلغ مجموع النقد وعروض التجارة النصاب المحدد"
        } else if !cash_and_trade_hawl_complete {
            "بلغ المجموع النصاب، لكن لم يكتمل الحول على جميع الأموال الداخلة في الحساب"
        } else {
            "بلغ مجموع النقد وعروض التجارة النصاب واكتمل الحول على الجميع"
        };
        let zakat = if eligible {
            zakat_minor(cash_and_trade_minor)?
        } else {
            0
        };
        if eligible {
            total_eligible_value_minor = total_eligible_value_minor
                .checked_add(cash_and_trade_minor)
                .ok_or(CalculationError::CalculationOverflow)?;
        }
        total_zakat_minor = total_zakat_minor
            .checked_add(zakat)
            .ok_or(CalculationError::CalculationOverflow)?;
        items.insert(
            0,
            AssetResult {
                label: "النقد وعروض التجارة".to_string(),
                net_value_minor: cash_and_trade_minor.to_string(),
                nisab_minor: nisab.map(|amount| amount.to_string()),
                eligible,
                zakat_minor: zakat.to_string(),
                reason: reason.to_string(),
            },
        );
    }

    Ok(CalculationResult {
        items,
        total_zakat_minor: total_zakat_minor.to_string(),
        total_eligible_value_minor: total_eligible_value_minor.to_string(),
    })
}

fn zakat_minor(net: i64) -> Result<i64, CalculationError> {
    let quotient = net / 40;
    quotient
        .checked_add(i64::from(net % 40 >= 20))
        .ok_or(CalculationError::CalculationOverflow)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn asset(
        kind: AssetKind,
        value: &str,
        nisab_value: &str,
        hawl: bool,
        debt: &str,
    ) -> AssetInput {
        AssetInput {
            kind,
            label: "اختبار".to_string(),
            value: value.to_string(),
            nisab_value: nisab_value.to_string(),
            hawl_complete: hawl,
            debt: debt.to_string(),
        }
    }

    #[test]
    fn below_nisab_has_no_zakat() {
        let result =
            calculate(vec![asset(AssetKind::Gold, "9999", "10000", true, "0")], "").unwrap();
        assert_eq!(result.total_zakat_minor, "0");
    }

    #[test]
    fn exactly_at_nisab_and_hawl_pays_two_point_five_percent() {
        let result = calculate(
            vec![asset(AssetKind::Gold, "10000", "10000", true, "0")],
            "",
        )
        .unwrap();
        assert_eq!(result.total_zakat_minor, "25000");
    }

    #[test]
    fn incomplete_hawl_means_no_zakat_in_this_model() {
        let result = calculate(
            vec![asset(AssetKind::Gold, "20000", "10000", false, "0")],
            "",
        )
        .unwrap();
        assert_eq!(result.total_zakat_minor, "0");
    }

    #[test]
    fn entered_debt_reduces_net_amount() {
        let result = calculate(
            vec![asset(AssetKind::Gold, "12000", "10000", true, "3000")],
            "",
        )
        .unwrap();
        assert_eq!(result.items[0].net_value_minor, "900000");
        assert_eq!(result.total_zakat_minor, "0");
    }

    #[test]
    fn cash_nisab_is_derived_in_rust_from_the_entered_gold_price() {
        let result =
            calculate(vec![asset(AssetKind::Cash, "85000", "", true, "0")], "1000").unwrap();
        assert_eq!(result.items[0].nisab_minor.as_deref(), Some("8500000"));
        assert_eq!(result.total_zakat_minor, "212500");
    }

    #[test]
    fn cash_and_trade_values_are_combined_for_a_single_nisab_test() {
        let result = calculate(
            vec![
                asset(AssetKind::Cash, "50000", "", true, "0"),
                asset(AssetKind::Property, "35000", "", true, "0"),
            ],
            "1000",
        )
        .unwrap();

        assert_eq!(result.items[0].label, "النقد وعروض التجارة");
        assert!(result.items[0].eligible);
        assert_eq!(result.items[0].net_value_minor, "8500000");
        assert_eq!(result.items[0].zakat_minor, "212500");
        assert_eq!(result.total_zakat_minor, "212500");
    }

    #[test]
    fn combined_cash_and_trade_requires_hawl_on_each_nonzero_asset() {
        let result = calculate(
            vec![
                asset(AssetKind::Cash, "50000", "", true, "0"),
                asset(AssetKind::Property, "35000", "", false, "0"),
            ],
            "1000",
        )
        .unwrap();

        assert!(!result.items[0].eligible);
        assert_eq!(result.items[0].zakat_minor, "0");
    }

    #[test]
    fn combined_cash_and_trade_rounds_once_for_the_combined_base() {
        let result = calculate(
            vec![
                asset(AssetKind::Cash, "0.20", "", true, "0"),
                asset(AssetKind::Property, "0.20", "", true, "0"),
                asset(AssetKind::Cash, "0.45", "", true, "0"),
            ],
            "0.01",
        )
        .unwrap();

        assert_eq!(result.items[0].zakat_minor, "2");
    }

    #[test]
    fn zakat_rounds_half_a_minor_unit_up() {
        let result =
            calculate(vec![asset(AssetKind::Gold, "1000.20", "1", true, "0")], "").unwrap();
        assert_eq!(result.total_zakat_minor, "2501");
    }

    #[test]
    fn invalid_precision_is_rejected() {
        let error =
            calculate(vec![asset(AssetKind::Gold, "10.001", "1", true, "0")], "").unwrap_err();
        assert!(matches!(error, CalculationError::InvalidAmount { .. }));
    }

    #[test]
    fn calculation_overflow_is_reported() {
        let error = calculate(
            vec![asset(AssetKind::Cash, "1", "", true, "0")],
            "92233720368547758",
        )
        .unwrap_err();
        assert!(matches!(error, CalculationError::CalculationOverflow));
    }
}
