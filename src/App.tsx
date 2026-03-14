import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./views/Dashboard";
import { Inventory } from "./views/Inventory";
import { Sales } from "./views/Sales";
import { Reports } from "./views/Reports";
import { Settings } from "./views/Settings";
import { User, Bell } from "lucide-react";

function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev: string) => prev === "light" ? "dark" : "light");
  };

  const renderView = () => {
    switch (activeView) {
      case "dashboard": return <Dashboard />;
      case "inventory": return <Inventory />;
      case "sales": return <Sales />;
      case "reports": return <Reports />;
      case "settings": return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar 
        activeView={activeView} 
        setActiveView={setActiveView} 
        theme={theme} 
        toggleTheme={toggleTheme} 
      />
      
      <main className="main-content">
        <header className="header">
          <div className="flex items-center gap-2">
            <span className="text-secondary">Sucursal Central</span>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="btn-ghost p-2 rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full"></span>
            </button>
            
            <div className="flex items-center gap-2 ml-2 pl-4 border-l border-border">
              <div className="text-right mr-2">
                <p className="text-sm font-bold">Admin Usuario</p>
                <p className="text-xs text-secondary">Administrador</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white">
                <User size={20} />
              </div>
            </div>
          </div>
        </header>

        {renderView()}
      </main>
    </div>
  );
}

export default App;
