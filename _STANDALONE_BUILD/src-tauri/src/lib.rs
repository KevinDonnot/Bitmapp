use std::collections::HashMap;
use std::sync::Mutex;

use tauri::menu::{CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder, SubmenuBuilder};
use tauri::{Emitter, Manager, Runtime};
use tauri_plugin_opener::OpenerExt;

#[derive(Clone, serde::Deserialize)]
struct ScreenEntry {
    // NAME CAN BE AN OBJECT {EN, FR} LIKE IN MENUBAR.VUE
    name: serde_json::Value,
    slug: String,
}

struct AppState {
    lang: Mutex<String>,
    screens: Mutex<Vec<ScreenEntry>>,
    skeleton: Mutex<bool>,
}

// RECEIVES THE SCREEN LIST FROM THE VUE APP (ALL_SCREENS_LOADED EVENT)
// AND REBUILDS THE NATIVE MENU'S "SCREENS" SUBMENU.
#[tauri::command]
fn set_screens(app: tauri::AppHandle, screens: Vec<ScreenEntry>) {
    let state = app.state::<AppState>();
    {
        let mut current = state.screens.lock().unwrap();
        *current = screens;
    }
    let lang = state.lang.lock().unwrap().clone();
    let screens = state.screens.lock().unwrap().clone();
    let skeleton = *state.skeleton.lock().unwrap();
    if let Ok(menu) = build_menu(&app, &lang, &screens, skeleton) {
        let _ = app.set_menu(menu);
    }
}

// RECEIVES THE SKELETON STATE FROM THE VUE APP AND UPDATES THE DISABLED MENU ITEMS
#[tauri::command]
fn set_skeleton(app: tauri::AppHandle, skeleton: bool) {
    let state = app.state::<AppState>();
    {
        let mut current = state.skeleton.lock().unwrap();
        if *current == skeleton {
            return;
        }
        *current = skeleton;
    }
    let lang = state.lang.lock().unwrap().clone();
    let screens = state.screens.lock().unwrap().clone();
    if let Ok(menu) = build_menu(&app, &lang, &screens, skeleton) {
        let _ = app.set_menu(menu);
    }
}

// LEARN MORE ABOUT TAURI COMMANDS AT https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn get_locale() -> String {
    tauri_plugin_os::locale().unwrap_or_default()
}

// NATIVE MACOS DIALOG BOXES (NSOPENPANEL FROM <INPUT TYPE="FILE">, ETC.)
// FOLLOW THE APP'S APPLELANGUAGES PREFERENCE DOMAIN.
fn apply_system_language(lang: &str) {
    #[cfg(target_os = "macos")]
    {
        use std::process::Command;
        let code = if lang.eq_ignore_ascii_case("fr") {
            "fr"
        } else {
            "en"
        };
        let mut domains = vec!["com.kevindonnot.bitmapp".to_string()];
        if let Ok(exe) = std::env::current_exe() {
            if let Some(stem) = exe.file_stem().and_then(|s| s.to_str()) {
                domains.push(stem.to_string());
            }
        }
        for domain in domains {
            let _ = Command::new("/usr/bin/defaults")
                .args(["write", &domain, "AppleLanguages", "-array", code])
                .status();
        }
    }
    #[cfg(not(target_os = "macos"))]
    let _ = lang;
}

#[tauri::command]
fn set_language(app: tauri::AppHandle, lang: String) {
    let lang = if lang.to_lowercase().contains("fr") {
        "FR"
    } else {
        "EN"
    };
    apply_system_language(lang);
    let state = app.state::<AppState>();
    {
        let mut current = state.lang.lock().unwrap();
        if current.as_str() == lang {
            return;
        }
        *current = lang.to_string();
    }
    let screens = app.state::<AppState>().screens.lock().unwrap().clone();
    let skeleton = *app.state::<AppState>().skeleton.lock().unwrap();
    if let Ok(menu) = build_menu(&app, lang, &screens, skeleton) {
        let _ = app.set_menu(menu);
    }
}

// WRITES A FILE CHOSEN VIA THE NATIVE DIALOG (IMAGE/ZIP EXPORT IN TAURI MODE)
#[tauri::command]
fn write_file(path: String, data: String) -> Result<(), String> {
    use base64::Engine as _;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|e| e.to_string())?;
    std::fs::write(&path, bytes).map_err(|e| e.to_string())
}

// READS A FILE CHOSEN VIA THE NATIVE DIALOG (JSON SETTINGS IMPORT IN TAURI MODE)
#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    use base64::Engine as _;
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}

fn os_lang() -> &'static str {
    match tauri_plugin_os::locale() {
        Some(locale) if locale.to_lowercase().contains("fr") => "FR",
        _ => "EN",
    }
}

fn menu_translations() -> HashMap<String, HashMap<String, String>> {
    // TRANSLATIONS.JS: "CONST TRANSLATIONS = { ...STRICT JSON... };" — WE EXTRACT THE OBJECT
    let src = include_str!("../../../js/translations.js");
    let json = &src[src.find('{').unwrap()..src.rfind('}').unwrap() + 1];
    serde_json::from_str(json).unwrap()
}

fn build_menu<R: Runtime, M: Manager<R>>(
    manager: &M,
    lang: &str,
    screens: &[ScreenEntry],
    skeleton: bool,
) -> tauri::Result<tauri::menu::Menu<R>> {
    let translations = menu_translations();
    let t = |key: &str| -> String {
        translations
            .get(key)
            .and_then(|langs| langs.get(lang).or_else(|| langs.get("EN")))
            .cloned()
            .unwrap_or_else(|| key.to_string())
    };

    // WILL BECOME THE APPLICATION SUBMENU ON MACOS
    let about_item = MenuItemBuilder::with_id("About", t("ABOUT")).build(manager)?;
    let quit_item = MenuItemBuilder::with_id("Quit", t("QUIT"))
        .accelerator("CmdOrCtrl+Q")
        .build(manager)?;

    let app_global = SubmenuBuilder::new(manager, t("BITMAPP"))
        .item(&about_item)
        .item(&quit_item)
        .build()?;

    let new_item = MenuItemBuilder::with_id("New", t("NEW"))
        .enabled(!skeleton)
        .accelerator("CmdOrCtrl+N")
        .build(manager)?;
    let open_item = MenuItemBuilder::with_id("Open", t("OPEN"))
        .accelerator("CmdOrCtrl+O")
        .build(manager)?;
    let save_item = MenuItemBuilder::with_id("Save", t("SAVE_IMAGE"))
        .enabled(!skeleton)
        .accelerator("CmdOrCtrl+S")
        .build(manager)?;

    let export_settings_item = MenuItemBuilder::with_id("ExportSettings", t("EXPORT_SETTINGS"))
        .enabled(!skeleton)
        .build(manager)?;

    let import_settings_item = MenuItemBuilder::with_id("ImportSettings", t("IMPORT_SETTINGS"))
        .enabled(!skeleton)
        .build(manager)?;

    let file = if cfg!(target_os = "macos") {
        SubmenuBuilder::new(manager, t("FILE"))
            .item(&new_item)
            .item(&open_item)
            .separator()
            .item(&save_item)
            .build()?
    } else {
        SubmenuBuilder::new(manager, t("FILE"))
            .item(&new_item)
            .item(&open_item)
            .separator()
            .item(&save_item)
            .separator()
            .item(&quit_item)
            .build()?
    };

    let mut screens_builder = SubmenuBuilder::new(manager, t("SCREENS"));
    for screen in screens {
        let label = screen
            .name
            .as_str()
            .map(str::to_string)
            .or_else(|| {
                screen
                    .name
                    .get(lang)
                    .or_else(|| screen.name.get("EN"))
                    .and_then(|v| v.as_str())
                    .map(str::to_string)
            })
            .unwrap_or_default();
        let item = MenuItemBuilder::with_id(format!("screen:{}", screen.slug), label)
            .enabled(!skeleton)
            .build(manager)?;
        screens_builder = screens_builder.item(&item);
    }
    let screens = screens_builder.build()?;

    let settings = SubmenuBuilder::new(manager, t("SETTINGS"))
        .item(&import_settings_item)
        .item(&export_settings_item)
        .build()?;

    let language_1 = CheckMenuItemBuilder::new(t("ENGLISH"))
        .id("EN")
        .checked(lang == "EN")
        .build(manager)?;

    let language_2 = CheckMenuItemBuilder::new(t("FRENCH"))
        .id("FR")
        .checked(lang == "FR")
        .build(manager)?;

    let language = SubmenuBuilder::new(manager, t("LANGUAGE"))
        .item(&language_1)
        .item(&language_2)
        .build()?;

    if cfg!(target_os = "macos") {
        MenuBuilder::new(manager)
            .items(&[&app_global, &file, &screens, &settings, &language])
            .build()
    } else {
        // NO APP SUBMENU ON LINUX/WINDOWS: QUIT LIVES AT THE END OF "FILE"
        // AND ABOUT IS A TOP-LEVEL ITEM THAT FIRES ITS ACTION DIRECTLY.
        MenuBuilder::new(manager)
            .items(&[&file, &screens, &settings, &language])
            .item(&about_item)
            .build()
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState {
            lang: Mutex::new(os_lang().to_string()),
            screens: Mutex::new(Vec::new()),
            skeleton: Mutex::new(true),
        })
        .setup(|app| {
            let lang = app.state::<AppState>().lang.lock().unwrap().clone();
            apply_system_language(&lang);
            let screens = app.state::<AppState>().screens.lock().unwrap().clone();
            let skeleton = *app.state::<AppState>().skeleton.lock().unwrap();
            let menu = build_menu(app.handle(), &lang, &screens, skeleton)?;
            app.set_menu(menu)?;
            Ok(())
        })
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            match id {
                "Quit" => app.exit(0),
                "About" => {
                    let _ = app.opener().open_url("https://bitmapp.cc", None::<&str>);
                }
                "New" => {
                    let _ = app.emit("menu-action", "new_image");
                }
                "Open" => {
                    let _ = app.emit("menu-action", "open_image");
                }
                "Save" => {
                    let _ = app.emit("menu-action", "save_image");
                }
                "ExportSettings" => {
                    let _ = app.emit("menu-action", "export_settings");
                }
                "ImportSettings" => {
                    let _ = app.emit("menu-action", "import_settings");
                }
                "EN" | "FR" => {
                    {
                        let state = app.state::<AppState>();
                        let mut lang = state.lang.lock().unwrap();
                        if lang.as_str() == id {
                            return;
                        }
                        *lang = id.to_string();
                    }
                    apply_system_language(id);
                    let _ = app.emit("lang-changed", id);
                    let screens = app.state::<AppState>().screens.lock().unwrap().clone();
                    let skeleton = *app.state::<AppState>().skeleton.lock().unwrap();
                    if let Ok(menu) = build_menu(app, id, &screens, skeleton) {
                        let _ = app.set_menu(menu);
                    }
                }
                id if id.starts_with("screen:") => {
                    let _ = app.emit("screen-selected", &id["screen:".len()..]);
                }
                _ => {}
            }
        })
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            get_locale,
            set_language,
            set_screens,
            set_skeleton,
            write_file,
            read_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
