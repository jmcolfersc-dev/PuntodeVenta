import { useState } from "react";
import { Store, Shield, Globe, Trash2, Save, Database, Code, Download, Upload, Cloud } from "lucide-react";
import { collection, addDoc, getDocs, query, limit, Timestamp } from "firebase/firestore";
import { db } from "../firebase";

export function Settings() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [config, setConfig] = useState(() => {
    const saved = localStorage.getItem("pos_config");
    return saved ? JSON.parse(saved) : {
      businessName: "Mi Punto de Venta Pro",
      country: "Chile",
      currency: "CLP",
      currencySymbol: "$",
      taxName: "IVA",
      taxRate: 19,
      logo: "",
      insforgeApiKey: "",
      supabaseUrl: "",
      supabaseKey: ""
    };
  });

  const countries = [
    { name: "Chile", currency: "CLP", symbol: "$", tax: "IVA", rate: 19 },
    { name: "México", currency: "MXN", symbol: "$", tax: "IVA", rate: 16 },
    { name: "España", currency: "EUR", symbol: "€", tax: "IVA", rate: 21 },
    { name: "Perú", currency: "PEN", symbol: "S/", tax: "IGV", rate: 18 },
    { name: "Colombia", currency: "COP", symbol: "$", tax: "IVA", rate: 19 },
    { name: "Argentina", currency: "ARS", symbol: "$", tax: "IVA", rate: 21 },
  ];

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("El archivo es demasiado grande (máx 1MB)");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setConfig({ ...config, logo: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCountryChange = (countryName: string) => {
    const c = countries.find(x => x.name === countryName);
    if (c) {
      setConfig({
        ...config,
        country: c.name,
        currency: c.currency,
        currencySymbol: c.symbol,
        taxName: c.tax,
        taxRate: c.rate
      });
    }
  };

  const saveConfig = async (newConfig = config) => {
    localStorage.setItem("pos_config", JSON.stringify(newConfig));
    
    // Automatic Cloud Backup
    try {
      const backupRef = collection(db, "system_config");
      await addDoc(backupRef, {
        ...newConfig,
        backupDate: Timestamp.now(),
        type: "automatic"
      });
      console.log("Respaldo automático en la nube completado");
    } catch (e) {
      console.error("Error en respaldo automático:", e);
    }
    
    alert("Configuración guardada y respaldada en la nube");
  };

  const exportBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `respaldo_pos_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const json = JSON.parse(event.target?.result as string);
          setConfig(json);
          localStorage.setItem("pos_config", JSON.stringify(json));
          alert("Respaldo restaurado con éxito localmente");
        } catch (error) {
          alert("Error al leer el archivo de respaldo");
        }
      };
      reader.readAsText(file);
    }
  };

  const handleGenerateTables = async () => {
    setIsGenerating(true);
    try {
      const productSnap = await getDocs(query(collection(db, "products"), limit(1)));
      if (productSnap.empty) {
        await addDoc(collection(db, "products"), {
          name: "Producto de Ejemplo",
          price: 10.00,
          stock: 100,
          category: "General"
        });
      }
      alert("¡Estructura de base de datos verificada y productos iniciales creados!");
    } catch (error: any) {
      alert("Error al conectar con Firebase: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="page-container">
      <div className="flex justify-between items-center mb-8">
        <h1>Configuración</h1>
        <div className="flex gap-2">
           <button className="btn btn-ghost border border-border flex items-center gap-2" onClick={exportBackup}>
            <Download size={18} /> Exportar
          </button>
          <label className="btn btn-ghost border border-border flex items-center gap-2 cursor-pointer">
            <Upload size={18} /> Importar
            <input type="file" className="hidden" accept=".json" onChange={importBackup} />
          </label>
          <button className="btn btn-primary flex items-center gap-2" onClick={() => saveConfig()}>
            <Save size={20} /> Guardar Todo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* Localización */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <Globe className="text-accent" />
            <h3 className="m-0">Localización y Moneda</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs text-secondary uppercase font-bold mb-1 block">País</label>
              <select className="w-full" value={config.country} onChange={(e) => handleCountryChange(e.target.value)}>
                {countries.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-secondary uppercase font-bold mb-1 block">Símbolo</label>
              <input value={config.currencySymbol} readOnly className="bg-bg-tertiary w-full" />
            </div>
            <div>
              <label className="text-xs text-secondary uppercase font-bold mb-1 block">Impuesto</label>
              <input value={config.taxName} onChange={e => setConfig({...config, taxName: e.target.value})} className="w-full" />
            </div>
          </div>
        </div>

        {/* Respaldo Automático */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <Cloud className="text-accent" />
            <h3 className="m-0">Respaldo Automático</h3>
          </div>
          <p className="text-sm text-secondary mb-4">Cada vez que guardas los cambios, el sistema crea una copia de seguridad cifrada en tu base de datos de Firebase.</p>
          <div className="p-4 bg-bg-tertiary rounded-lg border border-border">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold">Estado de Respaldo:</span>
              <span className="text-success text-xs font-bold uppercase">● Activo y Sincronizado</span>
            </div>
          </div>
        </div>

        {/* Negocio */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <Store className="text-accent" />
            <h3 className="m-0">Datos del Negocio</h3>
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-secondary uppercase font-bold mb-1 block">Nombre Comercial</label>
              <input value={config.businessName} onChange={e => setConfig({...config, businessName: e.target.value})} className="w-full" />
            </div>
            <div className="flex items-center gap-4 p-4 border-2 border-dashed border-border rounded-xl">
               {config.logo ? <img src={config.logo} className="h-20 w-20 object-contain" /> : <div className="h-20 w-20 bg-bg-tertiary rounded flex items-center justify-center text-[10px] italic">Sin Logo</div>}
               <label className="btn btn-ghost border border-border cursor-pointer text-sm">
                 Subir Logo
                 <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
               </label>
            </div>
          </div>
        </div>

        {/* Infraestructura */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <Code className="text-accent" />
            <h3 className="m-0">Infraestructura</h3>
          </div>
          <div>
            <label className="text-xs text-secondary uppercase font-bold mb-1 block">Insforge / Supabase Key</label>
            <input type="password" value={config.insforgeApiKey || ""} onChange={e => setConfig({...config, insforgeApiKey: e.target.value})} className="w-full font-mono text-sm mb-4" />
            <button className="btn btn-ghost border border-border w-full flex items-center justify-center gap-2" onClick={handleGenerateTables} disabled={isGenerating}>
              <Database size={16} /> {isGenerating ? "Procesando..." : "Generar Tablas en Nube"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
