// Parte de Windows de Raphael OS: ícono al lado del reloj, inicio automático, avisos y guardar respaldos.
use std::{
    collections::HashSet,
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use serde::Deserialize;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, State, WindowEvent,
};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_notification::NotificationExt;

/// Un aviso que la app (React) le pide programar al programa.
#[derive(Clone, Deserialize)]
struct Reminder {
    key: String,
    /// Momento del aviso, en milisegundos desde 1970.
    at: i64,
    title: String,
    body: String,
    section: String,
}

#[derive(Default)]
struct Inner {
    reminders: Vec<Reminder>,
    fired: HashSet<String>,
    /// Sección del último aviso mostrado y cuándo salió: al abrir la ventana se va directo ahí.
    pending: Option<(String, i64)>,
}
#[derive(Default)]
struct AppState(Mutex<Inner>);

const TEN_MIN: i64 = 10 * 60 * 1000;

fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

/// Avisos que ya toca mostrar: su hora pasó hace menos de 10 minutos y todavía no se mostraron.
fn take_due(inner: &mut Inner, now: i64) -> Vec<Reminder> {
    let due: Vec<Reminder> = inner
        .reminders
        .iter()
        .filter(|r| r.at <= now && now - r.at <= TEN_MIN && !inner.fired.contains(&r.key))
        .cloned()
        .collect();
    for r in &due {
        inner.fired.insert(r.key.clone());
    }
    if let Some(last) = due.last() {
        inner.pending = Some((last.section.clone(), now));
    }
    due
}

fn check(app: &AppHandle) {
    let state = app.state::<AppState>();
    let due = match state.0.lock() {
        Ok(mut inner) => take_due(&mut inner, now_ms()),
        Err(_) => return,
    };
    for r in due {
        let _ = app.notification().builder().title(&r.title).body(&r.body).show();
    }
}

/// Muestra la ventana y, si hace poco salió un aviso, abre su sección.
fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
    let state = app.state::<AppState>();
    let section = state.0.lock().ok().and_then(|mut i| i.pending.take()).filter(|(_, at)| now_ms() - at <= TEN_MIN);
    if let Some((section, _)) = section {
        let _ = app.emit("navigate", section);
    }
}

#[tauri::command]
fn set_reminders(app: AppHandle, state: State<AppState>, items: Vec<Reminder>) {
    if let Ok(mut inner) = state.0.lock() {
        let keys: HashSet<&String> = items.iter().map(|r| &r.key).collect();
        inner.fired.retain(|k| keys.contains(k));
        inner.reminders = items;
    }
    check(&app);
}

#[tauri::command]
fn take_pending_section(state: State<AppState>) -> Option<String> {
    let mut inner = state.0.lock().ok()?;
    let (section, at) = inner.pending.take()?;
    (now_ms() - at <= TEN_MIN).then_some(section)
}

#[tauri::command]
fn set_user_name(app: AppHandle, name: String) {
    if let Some(tray) = app.tray_by_id("main") {
        let tip = if name.trim().is_empty() { "Raphael OS".to_string() } else { format!("Raphael OS · {}", name.trim()) };
        let _ = tray.set_tooltip(Some(tip));
    }
}

/// Guarda un respaldo en la carpeta Descargas y devuelve dónde quedó.
#[tauri::command]
fn save_file(app: AppHandle, name: String, contents: String) -> Result<String, String> {
    let safe: String = name.chars().filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_')).collect();
    if safe.is_empty() || safe.starts_with('.') {
        return Err("Nombre de archivo no válido".into());
    }
    let dir = app.path().download_dir().or_else(|_| app.path().document_dir()).map_err(|e| e.to_string())?;
    let path = dir.join(safe);
    std::fs::write(&path, contents).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Si ya está abierto (por ejemplo escondido al lado del reloj), se muestra esa misma ventana.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![set_reminders, take_pending_section, set_user_name, save_file])
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Abrir Raphael OS", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Salir (ya no llegan avisos)", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            let mut tray = TrayIconBuilder::with_id("main")
                .tooltip("Raphael OS")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id().as_ref() {
                    "open" => show_main(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;

            // Al prender el computador parte escondido; si lo abre Dante, se muestra.
            if !std::env::args().any(|a| a == "--hidden") {
                show_main(app.handle());
            }

            // Revisa los avisos cada 30 segundos.
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_secs(30));
                check(&handle);
            });
            Ok(())
        })
        // Cerrar la ventana solo la esconde: el programa sigue al lado del reloj para poder avisar.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Raphael OS");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rem(key: &str, at: i64) -> Reminder {
        Reminder { key: key.into(), at, title: "t".into(), body: "b".into(), section: key.into() }
    }

    #[test]
    fn avisa_una_sola_vez_y_solo_si_toca() {
        let now = 1_000_000_000;
        let mut inner = Inner { reminders: vec![rem("futuro", now + 60_000), rem("ahora", now - 1_000), rem("viejo", now - TEN_MIN - 1)], ..Default::default() };
        let due = take_due(&mut inner, now);
        assert_eq!(due.len(), 1);
        assert_eq!(due[0].key, "ahora");
        assert_eq!(inner.pending.as_ref().map(|p| p.0.as_str()), Some("ahora"));
        assert!(take_due(&mut inner, now + 30_000).is_empty());
        assert_eq!(take_due(&mut inner, now + 61_000)[0].key, "futuro");
    }
}
