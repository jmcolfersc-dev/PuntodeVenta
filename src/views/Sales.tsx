import { useState, useEffect } from "react";
import { collection, addDoc, getDocs, updateDoc, doc, Timestamp } from "firebase/firestore";
import { db } from "../firebase";
import { ShoppingCart, Plus, Minus, Trash2, Receipt, Printer, Search, Image as ImageIcon, AlertCircle } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  image?: string;
  category?: string;
}

interface CartItem extends Product {
  quantity: number;
}

export function Sales() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showInvoiceToggle, setShowInvoiceToggle] = useState(() => {
    return localStorage.getItem("emit_pdf") === "true";
  });

  const config = JSON.parse(localStorage.getItem("pos_config") || '{"currencySymbol":"$", "taxRate": 19, "taxName": "IVA"}');

  useEffect(() => {
    localStorage.setItem("emit_pdf", showInvoiceToggle.toString());
  }, [showInvoiceToggle]);

  useEffect(() => {
    const fetch = async () => {
      const snap = await getDocs(collection(db, "products"));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
      setProducts(list);
      setFilteredProducts(list);
    };
    fetch();
  }, []);

  useEffect(() => {
    const lower = searchQuery.toLowerCase();
    setFilteredProducts(products.filter(p => 
      p.name.toLowerCase().includes(lower) || 
      (p.category || "").toLowerCase().includes(lower)
    ));
  }, [searchQuery, products]);

  const addToCart = (p: Product) => {
    if (p.stock <= 0) return alert("Producto sin stock");
    setCart(prev => {
      const existing = prev.find(item => item.id === p.id);
      if (existing) {
        return prev.map(item => item.id === p.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...p, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string, all = false) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === id);
      if (existing && !all && existing.quantity > 1) {
        return prev.map(item => item.id === id ? { ...item, quantity: item.quantity - 1 } : item);
      }
      return prev.filter(item => item.id !== id);
    });
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const tax = subtotal * (config.taxRate / 100);
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    try {
      const saleData = {
        items: cart.map(item => ({ name: item.name, price: item.price, quantity: item.quantity })),
        subtotal,
        tax,
        total,
        timestamp: new Date().toLocaleString(),
        business_name: config.businessName || "Mi Negocio"
      };

      // Guardar en Firebase
      const saleRef = await addDoc(collection(db, "sales"), {
        ...saleData,
        timestamp: Timestamp.now(),
        invoiceEmitted: showInvoiceToggle
      });

      // Update stock
      for (const item of cart) {
        const productRef = doc(db, "products", item.id);
        await updateDoc(productRef, {
          stock: item.stock - item.quantity
        });
      }

      if (showInvoiceToggle) {
        try {
          const path = await invoke("generate_pdf", { data: { ...saleData, id: saleRef.id } });
          console.log("PDF generado en:", path);
          alert(`Factura generada en: ${path}`);
        } catch (err) {
          console.error("Error en Rust PDF:", err);
          window.print(); // Fallback
        }
      } else {
        alert("Venta completada con éxito");
      }

      setCart([]);
    } catch (e) {
      console.error(e);
      alert("Error al procesar la venta");
    } finally {
      setIsProcessing(false);
    }
  };

  const lastSaleTimestamp = new Date().toLocaleString();

  return (
    <div className="page-container flex gap-8">
      {/* Printable Area (Fallback) */}
      <div className="printable-receipt hidden">
        <div style={{ textAlign: 'center', marginBottom: '10px' }}>
          {config.logo && <img src={config.logo} alt="Logo" style={{ maxWidth: '40mm', marginBottom: '5px' }} />}
          <h2 style={{ margin: 0 }}>{config.businessName}</h2>
          <p style={{ fontSize: '10px', margin: '2px 0' }}>Comprobante de Pago</p>
          <p style={{ fontSize: '10px' }}>{lastSaleTimestamp}</p>
        </div>
        <div style={{ borderBottom: '1px dashed black', margin: '10px 0' }}></div>
        {cart.map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
            <span>{item.quantity} x {item.name}</span>
            <span>{config.currencySymbol}{(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div style={{ borderBottom: '1px dashed black', margin: '10px 0' }}></div>
        <div style={{ textAlign: 'right', fontWeight: 'bold' }}>
          <p style={{ margin: '2px 0' }}>SUBTOTAL: {config.currencySymbol}{subtotal.toFixed(2)}</p>
          <p style={{ margin: '2px 0' }}>{config.taxName}: {config.currencySymbol}{tax.toFixed(2)}</p>
          <p style={{ fontSize: '14px', margin: '5px 0' }}>TOTAL: {config.currencySymbol}{total.toFixed(2)}</p>
        </div>
      </div>

      {/* Catalogo */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h1 className="m-0">Ventas</h1>
          <div className="relative">
             <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
             <input 
              type="text" 
              placeholder="Buscar producto o categoría..." 
              className="pl-10 w-64 h-10" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
             />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <div className="grid grid-cols-4 gap-4 pb-4">
            {filteredProducts.map(p => (
              <div 
                key={p.id} 
                className="card border-none bg-bg-secondary p-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-accent group transition-all" 
                onClick={() => addToCart(p)}
                style={{ height: '220px' }}
              >
                <div className="h-28 bg-bg-tertiary relative overflow-hidden">
                  {p.image ? (
                    <img src={p.image} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt={p.name} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-secondary/30">
                      <ImageIcon size={48} />
                    </div>
                  )}
                  <div className="absolute top-2 left-2">
                    <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-md shadow-sm ${p.stock > 10 ? 'bg-success text-white' : 'bg-danger text-white'}`}>
                      {p.stock} STOCK
                    </span>
                  </div>
                </div>
                
                <div className="p-3 flex flex-col justify-between h-[calc(220px-112px)]">
                  <div>
                    <p className="text-[10px] text-secondary font-bold uppercase mb-0.5 truncate">{p.category || 'General'}</p>
                    <h4 className="m-0 text-xs line-clamp-2 leading-tight font-bold group-hover:text-accent transition-colors">{p.name}</h4>
                  </div>
                  
                  <div className="flex items-center justify-between mt-auto">
                    <div className="text-lg font-black text-accent">
                      {config.currencySymbol}{p.price.toFixed(2)}
                    </div>
                    <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Plus size={18} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {filteredProducts.length === 0 && (
            <div className="text-center py-12 text-secondary">
              <AlertCircle size={40} className="mx-auto mb-2 opacity-20" />
              <p>No se encontraron productos.</p>
            </div>
          )}
        </div>
      </div>

      {/* Carrito */}
      <div className="w-96 flex flex-col no-print">
        <div className="card flex-1 flex flex-col overflow-hidden shadow-2xl border-none">
          <div className="flex items-center gap-2 mb-6 border-b border-border pb-4">
            <ShoppingCart className="text-accent" />
            <h3 className="m-0">Carrito de Compra</h3>
            <span className="ml-auto bg-accent/10 text-accent text-xs font-bold px-2 py-1 rounded-full">{cart.length}</span>
          </div>
          
          <div className="flex-1 overflow-y-auto mb-6 pr-2 custom-scrollbar">
            {cart.length === 0 ? (
              <div className="text-center py-12 text-secondary/50">
                <ShoppingCart size={48} className="mx-auto mb-4 opacity-10" />
                <p>Tu carrito está vacío</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {cart.map(item => (
                  <div key={item.id} className="flex gap-3 items-center bg-bg-tertiary p-2 rounded-xl border border-transparent hover:border-border transition-all">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-bg-secondary flex-shrink-0">
                      {item.image ? (
                        <img src={item.image} className="w-full h-full object-cover" alt={item.name} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-secondary/40">
                          <ImageIcon size={16} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-xs m-0 truncate">{item.name}</p>
                      <p className="text-[10px] text-accent font-black m-0">{config.currencySymbol}{item.price.toFixed(2)} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => removeFromCart(item.id)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-secondary text-secondary"><Minus size={14} /></button>
                      <button onClick={() => removeFromCart(item.id, true)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-danger/10 text-danger"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4 bg-bg-secondary">
            <div className="space-y-1 mb-4">
              <div className="flex justify-between text-[11px] text-secondary">
                <span>Subtotal</span>
                <span>{config.currencySymbol}{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-secondary">
                <span>{config.taxName} ({config.taxRate}%)</span>
                <span>{config.currencySymbol}{tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xl font-black text-accent pt-2">
                <span>TOTAL</span>
                <span>{config.currencySymbol}{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4 p-3 bg-bg-tertiary rounded-xl border border-border">
               <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                    <Receipt size={16} className="text-accent" />
                 </div>
                 <span className="text-xs font-bold">Emitir Comprobante</span>
               </div>
               <label className="toggle-switch">
                 <input 
                   type="checkbox" 
                   checked={showInvoiceToggle} 
                   onChange={e => setShowInvoiceToggle(e.target.checked)}
                 />
                 <span className="slider"></span>
               </label>
            </div>

            <button 
              className="btn btn-primary w-full py-4 text-sm uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl rounded-xl"
              disabled={cart.length === 0 || isProcessing}
              onClick={handleCheckout}
            >
              <Printer size={18} />
              {isProcessing ? "Procesando..." : "Finalizar Venta"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
