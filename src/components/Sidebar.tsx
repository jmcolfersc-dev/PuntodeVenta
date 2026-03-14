import { LayoutDashboard, ShoppingCart, Package, Settings, BarChart3, Sun, Moon } from "lucide-react";

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  theme: string;
  toggleTheme: () => void;
}

export function Sidebar({ activeView, setActiveView, theme, toggleTheme }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Panel", icon: LayoutDashboard },
    { id: "sales", label: "Ventas", icon: ShoppingCart },
    { id: "inventory", label: "Inventario", icon: Package },
    { id: "reports", label: "Reportes", icon: BarChart3 },
    { id: "settings", label: "Configuración", icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <ShoppingCart size={24} />
        <span>Punto de Venta</span>
      </div>
      
      <nav className="nav-links">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeView === item.id ? "active" : ""}`}
            onClick={() => setActiveView(item.id)}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button className="theme-toggle-btn" onClick={toggleTheme}>
          {theme === "light" ? (
            <><Moon size={18} /> <span>Oscuro</span></>
          ) : (
            <><Sun size={18} /> <span>Claro</span></>
          )}
        </button>
      </div>
    </aside>
  );
}
