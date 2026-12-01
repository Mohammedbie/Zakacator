use crate::domain::{self, AssetInput, CalculationResult};

#[tauri::command]
pub fn calculate_zakat(
    assets: Vec<AssetInput>,
    gold_gram_price: String,
) -> Result<CalculationResult, String> {
    if assets.len() > 20 {
        return Err("عدد بنود الأصول يتجاوز الحد المسموح".to_string());
    }
    domain::calculate(assets, &gold_gram_price).map_err(|error| error.message())
}

use serde::Serialize;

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
