mod commands;
mod domain;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::calculate_zakat,
            commands::get_calculation_policy
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
}
