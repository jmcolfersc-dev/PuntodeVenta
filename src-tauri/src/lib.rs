use tauri::command;
use printpdf::*;
use std::fs::File;
use std::io::BufWriter;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
struct SaleItem {
    name: String,
    price: f64,
    quantity: i32,
}

#[derive(Debug, Serialize, Deserialize)]
struct SaleData {
    id: Option<String>,
    items: Vec<SaleItem>,
    subtotal: f64,
    tax: f64,
    total: f64,
    timestamp: String,
    business_name: String,
}

#[command]
fn generate_pdf(data: SaleData) -> Result<String, String> {
    // printpdf 0.7.x API: PdfDocument::new takes 4 arguments
    let (doc, page1, layer1) = PdfDocument::new("Factura", Mm(80.0), Mm(200.0), "Layer 1");
    let current_layer = doc.get_page(page1).get_layer(layer1);

    // Basic font (builtin)
    let font = doc.add_builtin_font(BuiltinFont::CourierBold).map_err(|e| e.to_string())?;

    // Header
    current_layer.use_text(format!("{}", data.business_name), 12.0, Mm(10.0), Mm(190.0), &font);
    current_layer.use_text("COMPROBANTE DE PAGO", 10.0, Mm(10.0), Mm(185.0), &font);
    current_layer.use_text(format!("Fecha: {}", data.timestamp), 8.0, Mm(10.0), Mm(180.0), &font);
    current_layer.use_text("--------------------------------", 10.0, Mm(10.0), Mm(175.0), &font);

    let mut y = 170.0;
    for item in data.items {
        current_layer.use_text(format!("{:.0}x {}", item.quantity, item.name), 8.0, Mm(5.0), Mm(y), &font);
        current_layer.use_text(format!("{:.2}", item.price * (item.quantity as f64)), 8.0, Mm(65.0), Mm(y), &font);
        y -= 5.0;
        if y < 20.0 { break; } // Simple overflow check
    }

    current_layer.use_text("--------------------------------", 10.0, Mm(10.0), Mm(y - 5.0), &font);
    current_layer.use_text(format!("TOTAL: {:.2}", data.total), 12.0, Mm(35.0), Mm(y - 12.0), &font);
    current_layer.use_text("Gracias por su compra!", 8.0, Mm(20.0), Mm(y - 20.0), &font);

    let path = std::env::temp_dir().join(format!("ticket_{}.pdf", data.id.unwrap_or_else(|| "new".to_string())));
    let file = File::create(&path).map_err(|e| e.to_string())?;
    doc.save(&mut BufWriter::new(file)).map_err(|e| e.to_string())?;

    Ok(path.to_str().unwrap().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![generate_pdf])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
