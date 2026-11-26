use serde::Serialize;
use crate::domain::{self, AssetInput, CalculationResult};

#[tauri::command]
pub fn calculate_zakat(assets: Vec<AssetInput>) -> Result<CalculationResult, String> {
    if assets.len() > 20 {
        return Err("عدد بنود الأصول يتجاوز الحد المسموح".to_string());
    }
    if assets.iter().any(|a| !a.value.is_finite() || !a.debt.is_finite()
        || !a.nisab_value.is_finite() || a.value < 0.0 || a.debt < 0.0 || a.nisab_value <= 0.0) {
        return Err("توجد قيمة مالية غير صالحة".to_string());
    }
    Ok(domain::calculate(assets))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CalculationPolicy {
    pub rate_percent: f64,
    pub cash_and_trade_nisab: &'static str,
    pub hawl: &'static str,
    pub method_note: &'static str,
}

#[tauri::command]
pub fn get_calculation_policy() -> CalculationPolicy {
    CalculationPolicy {
        rate_percent: 2.5,
        cash_and_trade_nisab: "قيمة 85 جرامًا من الذهب عيار 21",
        hawl: "مرور عام قمري كامل",
        method_note: "هذه الحاسبة تعرض كل فئة على حدة وفق إعدادها الحالي. وتوجد فتوى لدار الإفتاء المصرية بضم النقد إلى عروض التجارة عند اكتمال الحول؛ راجع التنبيه والمراجع داخل التطبيق.",
    }
}
