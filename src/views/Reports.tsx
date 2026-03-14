import { useState, useEffect, useMemo } from "react";
import { collection, getDocs, query, orderBy, Timestamp } from "firebase/firestore";
import { db } from "../firebase";
import { BarChart3, TrendingUp, Download, X, Search, Printer, Calendar } from "lucide-react";
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { invoke } from "@tauri-apps/api/core";

export function Reports() {
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [selectedSale, setSelectedSale] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSales = async () => {
      try {
        const q = query(collection(db, "sales"), orderBy("timestamp", "desc"));
        const snap = await getDocs(q);
        setSalesHistory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSales();
  }, []);

  const formatDate = (ts: any) => {
    if (!ts) return "N/A";
    const date = ts instanceof Timestamp ? ts.toDate() : new Date(ts.seconds * 1000);
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredSales = useMemo(() => {
    return salesHistory.filter(sale => 
      sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.items?.some((item: any) => item.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [salesHistory, searchTerm]);

  // Data for charts
  const chartData = useMemo(() => {
    const daily: Record<string, number> = {};
    salesHistory.slice(0, 30).reverse().forEach(sale => {
      const date = sale.timestamp instanceof Timestamp ? sale.timestamp.toDate() : new Date(sale.timestamp.seconds * 1000);
      const day = date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
      daily[day] = (daily[day] || 0) + (sale.total || 0);
    });
    return Object.entries(daily).map(([name, total]) => ({ name, total }));
  }, [salesHistory]);

  const config = JSON.parse(localStorage.getItem("pos_config") || '{"currencySymbol":"$", "businessName": "Mi Negocio"}');

  const stats = useMemo(() => {
    const total = salesHistory.reduce((acc, s) => acc + (s.total || 0), 0);
    return {
      total,
      count: salesHistory.length,
      avg: total / (salesHistory.length || 1)
    };
  }, [salesHistory]);

  if (loading) return <div className="page-container flex items-center justify-center">Cargando...</div>;

  return (
    <div className="page-container flex flex-col gap-6" style={{maxWidth: '100%'}}>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="m-0">Reportes de Ventas</h1>
          <p className="text-secondary text-sm">Monitorea el rendimiento de tu negocio</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary">
             <Calendar size={18} /> Filtrar Fecha
          </button>
          <button className="btn btn-primary">
            <Download size={18} /> Exportar CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} className="card bg-accent text-white border-none shadow-xl">
          <h3 className="text-white/80 text-xs uppercase letter-spacing-wide mb-1">Ventas Totales</h3>
          <p className="text-2xl font-black">{config.currencySymbol}{stats.total.toLocaleString()}</p>
          <div className="mt-2 flex items-center gap-1 text-xs text-white/80">
             <TrendingUp size={14} /> +12% vs mes anterior
          </div>
        </motion.div>
        <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} transition={{delay: 0.1}} className="card">
          <h3 className="text-secondary text-xs uppercase mb-1">Operaciones</h3>
          <p className="text-2xl font-black">{stats.count}</p>
          <p className="mt-2 text-xs text-success font-bold">Activo hoy</p>
        </motion.div>
        <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} transition={{delay: 0.2}} className="card">
          <h3 className="text-secondary text-xs uppercase mb-1">Promedio Ticket</h3>
          <p className="text-2xl font-black">{config.currencySymbol}{stats.avg.toFixed(2)}</p>
          <p className="mt-2 text-xs text-secondary">Basado en {stats.count} ventas</p>
        </motion.div>
        <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} transition={{delay: 0.3}} className="card">
          <h3 className="text-secondary text-xs uppercase mb-1">Productos Vendidos</h3>
          <p className="text-2xl font-black">{salesHistory.reduce((acc, s) => acc + (s.items?.length || 0), 0)}</p>
          <p className="mt-2 text-xs text-secondary">Volumen total</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-3 gap-6 flex-1 min-h-0">
        <div className="col-span-2 flex flex-col gap-6">
          <div className="card flex-1 flex flex-col">
            <h3 className="mb-4 flex items-center gap-2"><BarChart3 size={18} className="text-accent"/> Tendencia de Ventas (Últimos 30 días)</h3>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: 'var(--text-secondary)'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: 'var(--text-secondary)'}} />
                  <Tooltip 
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', background: 'var(--bg-primary)'}}
                    itemStyle={{fontSize: '12px', fontWeight: 'bold'}}
                  />
                  <Area type="monotone" dataKey="total" stroke="var(--accent)" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="m-0">Transacciones</h3>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input 
                type="text" 
                placeholder="Buscar..." 
                className="pl-9 text-xs w-44" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <div className="flex flex-col gap-2">
              {filteredSales.map(sale => (
                <div 
                  key={sale.id} 
                  className="p-3 bg-bg-tertiary rounded-lg border border-transparent hover:border-accent cursor-pointer transition-all"
                  onClick={() => setSelectedSale(sale)}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono text-[10px] text-secondary">#{sale.id.substring(0, 8)}</span>
                    <span className="text-xs font-bold text-accent">{config.currencySymbol}{sale.total?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-secondary">{formatDate(sale.timestamp)}</span>
                    <span className="text-[10px] bg-bg-secondary px-1.5 py-0.5 rounded">{sale.items?.length} Prod.</span>
                  </div>
                </div>
              ))}
              {filteredSales.length === 0 && (
                <div className="text-center py-8 text-secondary text-xs">No se encontraron ventas.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedSale && (
          <motion.div 
            initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}
            className="modal-overlay" 
            onClick={() => setSelectedSale(null)}
          >
            <motion.div 
              initial={{scale: 0.9, y: 20}} animate={{scale: 1, y: 0}} exit={{scale: 0.9, y: 20}}
              className="modal-content overflow-hidden flex flex-col" 
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-start mb-6 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                    <TrendingUp className="text-accent" />
                  </div>
                  <div>
                    <h2 className="m-0 text-lg">Detalle de Transacción</h2>
                    <p className="text-secondary text-xs m-0">Comprobante #{selectedSale.id}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedSale(null)} className="p-2 hover:bg-bg-tertiary rounded-full transition-colors"><X size={20} /></button>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                  <p className="text-[10px] text-secondary uppercase font-bold mb-1">Fecha y Hora</p>
                  <p className="font-semibold text-sm">{formatDate(selectedSale.timestamp)}</p>
                </div>
                <div className="p-3 bg-bg-secondary rounded-lg border border-border text-right">
                  <p className="text-[10px] text-secondary uppercase font-bold mb-1">Total Pagado</p>
                  <p className="font-black text-xl text-accent">{config.currencySymbol}{selectedSale.total?.toFixed(2)}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto mb-6 pr-2">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-[10px]">Producto</th>
                      <th className="text-right text-[10px]">Precio</th>
                      <th className="text-center text-[10px]">Cant.</th>
                      <th className="text-right text-[10px]">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSale.items?.map((item: any, idx: number) => (
                      <tr key={idx}>
                        <td className="text-xs font-semibold">{item.name}</td>
                        <td className="text-right text-xs">{config.currencySymbol}{(item.price || 0).toFixed(2)}</td>
                        <td className="text-center text-xs">{item.quantity}</td>
                        <td className="text-right font-bold text-xs">{config.currencySymbol}{((item.price || 0) * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-3 no-print pt-4 border-t border-border">
                <button 
                  className="btn btn-secondary" 
                  onClick={async () => {
                    try {
                      const path = await invoke("generate_pdf", { 
                        data: {
                          id: selectedSale.id,
                          items: selectedSale.items.map((item: any) => ({ 
                            name: item.name, 
                            price: item.price || 0, 
                            quantity: item.quantity 
                          })),
                          subtotal: selectedSale.subtotal || 0,
                          tax: selectedSale.tax || 0,
                          total: selectedSale.total || 0,
                          timestamp: formatDate(selectedSale.timestamp),
                          business_name: config.businessName || "Mi Negocio"
                        }
                      });
                      alert(`Ticket generado en: ${path}`);
                    } catch (err) {
                      console.error(err);
                      window.print();
                    }
                  }}
                >
                  <Printer size={16} /> Reimprimir Ticket
                </button>
                <button className="btn btn-primary px-8" onClick={() => setSelectedSale(null)}>Listo</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
