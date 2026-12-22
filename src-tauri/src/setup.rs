//! Start-up: the data folder in the install folder, managed state, the asset scope for database
//! icons and both windows.
//! Closing the main window ends the app, widget included.

use tauri::{App, Manager, Window, WindowEvent};

use crate::error::Result;
use crate::lcu::connection::LcuConnection;
use crate::lcu::live::LiveClient;
use crate::storage::paths::DataPaths;
use crate::window::overlay::{self, Overlay};
use crate::window::{fatal, main_window, tracker};

pub fn setup(app: &mut App) -> Result<()> {
    let handle = app.handle().clone();
    let paths = match DataPaths::new(&handle) {
        Ok(paths) => paths,
        Err(e) => {
            fatal::show(&format!(
                "Grieta Coach keeps its data next to the program, but cannot write there:\n{e}\n\n\
                 Reinstall it into a folder you can write to, e.g. C:\\Riot Games\\Grieta Coach."
            ));
            std::process::exit(1);
        }
    };
    // Database icons are shown straight from disk through the asset protocol.
    let scope = handle.asset_protocol_scope();
    scope.allow_directory(paths.root.join("data"), true)?;
    scope.allow_directory(&paths.bundled, true)?;
    let webview = paths.webview();
    app.manage(paths);
    app.manage(LcuConnection::new()?);
    app.manage(LiveClient::new()?);
    app.manage(Overlay::default());
    main_window::create(&handle, &webview)?;
    overlay::create(&handle, &webview)?;
    tracker::spawn(handle);
    Ok(())
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if window.label() == main_window::LABEL && matches!(event, WindowEvent::Destroyed) {
        window.app_handle().exit(0);
    }
}
