import { useState, useEffect, useRef } from "react";
import { collection, addDoc, getDocs, deleteDoc, doc, writeBatch, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Plus, Trash2, Edit2, Upload, FileSpreadsheet, X, AlertCircle, Image as ImageIcon, Search } from "lucide-react";
import * as XLSX from 'xlsx';
import Papa, { ParseResult } from 'papaparse';
import { motion, AnimatePresence } from 'framer-motion';

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  image?: string;
}

export function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", price: 0, stock: 0, category: "", image: "" });
  
  // Import state
  const [importData, setImportData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    const snap = await getDocs(collection(db, "products"));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    setProducts(list);
    setFilteredProducts(list);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const lower = searchTerm.toLowerCase();
    setFilteredProducts(products.filter(p => 
      p.name.toLowerCase().includes(lower) || 
      (p.category || "").toLowerCase().includes(lower)
    ));
  }, [searchTerm, products]);

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditingId(product.id);
      setFormData({ 
        name: product.name, 
        price: product.price, 
        stock: product.stock, 
        category: product.category || "", 
        image: product.image || "" 
      });
    } else {
      setEditingId(null);
      setFormData({ name: "", price: 0, stock: 0, category: "", image: "" });
    }
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateDoc(doc(db, "products", editingId), formData);
      } else {
        await addDoc(collection(db, "products"), formData);
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert("Error al guardar el producto");
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("¿Estás seguro de eliminar este producto?")) {
      await deleteDoc(doc(db, "products", id));
      fetchProducts();
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    if (file.name.endsWith('.csv')) {
      reader.onload = (e) => {
        const text = e.target?.result as string;
        Papa.parse(text, {
          header: true,
          complete: (results: ParseResult<any>) => {
            setImportData(results.data);
            if (results.data.length > 0) {
              const cols = Object.keys(results.data[0]);
              setColumns(cols);
              autoMap(cols);
            }
          }
        });
      };
      reader.readAsText(file);
    } else {
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        setImportData(json);
        if (json.length > 0) {
          const cols = Object.keys(json[0] as any);
          setColumns(cols);
          autoMap(cols);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const autoMap = (cols: string[]) => {
    const newMapping: Record<string, string> = {};
    cols.forEach(col => {
      const c = col.toLowerCase();
      if (c.includes('nom') || c.includes('product')) newMapping['name'] = col;
      if (c.includes('prec') || c.includes('val') || c.includes('cost')) newMapping['price'] = col;
      if (c.includes('stock') || c.includes('cant') || c.includes('exist')) newMapping['stock'] = col;
      if (c.includes('cat') || c.includes('rubro') || c.includes('tipo')) newMapping['category'] = col;
    });
    setMapping(newMapping);
  };

  const handleImport = async () => {
    const batch = writeBatch(db);
    const productsRef = collection(db, "products");
    
    importData.forEach(row => {
      const p = {
        name: row[mapping['name']] || "Sin nombre",
        price: parseFloat(row[mapping['price']]) || 0,
        stock: parseInt(row[mapping['stock']]) || 0,
        category: row[mapping['category']] || "General"
      };
      if (p.name) {
        const newDocRef = doc(productsRef);
        batch.set(newDocRef, p);
      }
    });

    await batch.commit();
    setIsImporting(false);
    setImportData([]);
    fetchProducts();
    alert("Productos importados con éxito");
  };

  const config = JSON.parse(localStorage.getItem("pos_config") || '{"currencySymbol":"$"}');

  return (
    <div className="page-container">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="m-0">Gestión de Inventario</h1>
          <p className="text-secondary text-sm">Administra tus productos, precios e imágenes</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
            <input 
              type="text" 
              placeholder="Buscar producto..." 
              className="pl-10 h-10 w-64"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary" onClick={() => setIsImporting(true)}>
            <Upload size={18} /> Importar
          </button>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} /> Nuevo Producto
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th className="w-16"></th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th className="text-right pr-6">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(p => (
                <tr key={p.id}>
                  <td>
                    {p.image ? (
                      <img src={p.image} className="w-10 h-10 rounded-lg object-cover" alt={p.name} />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-bg-tertiary flex items-center justify-center text-secondary">
                        <ImageIcon size={18} />
                      </div>
                    )}
                  </td>
                  <td className="font-bold">{p.name}</td>
                  <td>
                    <span className="bg-bg-tertiary px-2 py-1 rounded text-xs select-none">{p.category || 'General'}</span>
                  </td>
                  <td className="text-accent font-black">{config.currencySymbol}{p.price.toFixed(2)}</td>
                  <td>
                    <span className={`font-bold ${p.stock < 10 ? 'text-danger' : 'text-success'}`}>{p.stock}</span>
                  </td>
                  <td className="flex justify-end gap-2 pr-6">
                    <button 
                      className="p-2 hover:bg-bg-tertiary rounded-lg transition-colors"
                      onClick={() => handleOpenModal(p)}
                    >
                      <Edit2 size={16} className="text-secondary"/>
                    </button>
                    <button 
                      className="p-2 hover:bg-danger/10 rounded-lg transition-colors" 
                      onClick={() => handleDelete(p.id)}
                    >
                      <Trash2 size={16} className="text-danger"/>
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-secondary">
                    <div className="flex flex-col items-center gap-2">
                       <AlertCircle size={40} className="text-border" />
                       <p>{searchTerm ? "No se encontraron productos para tu búsqueda." : "No hay productos registrados."}</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
            <motion.div 
              initial={{opacity: 0, scale: 0.9}} 
              animate={{opacity: 1, scale: 1}} 
              exit={{opacity: 0, scale: 0.9}}
              className="modal-content max-w-lg" 
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="m-0">{editingId ? "Editar Producto" : "Nuevo Producto"}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-bg-tertiary rounded-full transition-colors"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveProduct} className="flex flex-col gap-4">
                <div className="flex items-center gap-6 mb-4">
                  <div 
                    className="w-32 h-32 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-accent group overflow-hidden relative"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    {formData.image ? (
                      <>
                        <img src={formData.image} className="w-full h-full object-cover" alt="Preview" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <ImageIcon className="text-white" />
                        </div>
                      </>
                    ) : (
                      <>
                        <ImageIcon size={32} className="text-secondary group-hover:text-accent mb-2" />
                        <span className="text-[10px] uppercase font-bold text-secondary">Imagen</span>
                      </>
                    )}
                    <input 
                      type="file" 
                      ref={imageInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={handleImageChange}
                    />
                  </div>

                  <div className="flex-1 flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] uppercase font-bold text-secondary">Nombre del Producto</label>
                      <input 
                        placeholder="Ej. Coca Cola 350ml" 
                        value={formData.name} 
                        onChange={e => setFormData({...formData, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] uppercase font-bold text-secondary">Categoría</label>
                      <input 
                        placeholder="Ej. Bebidas" 
                        value={formData.category} 
                        onChange={e => setFormData({...formData, category: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold text-secondary">Precio ({config.currencySymbol})</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={formData.price} 
                      onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold text-secondary">Stock Actual</label>
                    <input 
                      type="number" 
                      value={formData.stock} 
                      onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})}
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button type="button" className="btn btn-ghost flex-1" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary px-12">
                    {editingId ? "Actualizar Producto" : "Guardar Producto"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import Modal Implementation... (Truncated for brevity but remains same in real file) */}
      <AnimatePresence>
        {isImporting && (
          <div className="modal-overlay" onClick={() => setIsImporting(false)}>
            <motion.div 
              initial={{opacity: 0, y: 20}} 
              animate={{opacity: 1, y: 0}} 
              exit={{opacity: 0, y: 20}}
              className="modal-content max-w-2xl" 
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="m-0">Importar Productos</h2>
                <button onClick={() => setIsImporting(false)} className="p-2 hover:bg-bg-tertiary rounded-full transition-colors"><X size={20} /></button>
              </div>

              {importData.length === 0 ? (
                <div 
                  className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-accent transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileSpreadsheet size={48} className="mx-auto mb-4 text-secondary" />
                  <p className="font-bold">Haz clic para cargar Excel o CSV</p>
                  <p className="text-xs text-secondary mt-2">O pega tus datos directamente aquí</p>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".csv, .xlsx, .xls" 
                    onChange={e => e.target.files?.[0] && processFile(e.target.files[0])}
                  />
                  <textarea 
                    className="mt-4 w-full h-24 p-3 bg-bg-tertiary rounded-lg border border-border text-xs focus:ring-0" 
                    placeholder="ID  Nombre  Precio  Stock..."
                    onPaste={(e) => {
                      const text = e.clipboardData.getData('text');
                      Papa.parse(text, {
                        header: false,
                        delimiter: '\t',
                        complete: (results: ParseResult<string[]>) => {
                          if (results.data.length > 0) {
                            const firstRow = results.data[0];
                            setColumns(firstRow.map((_, i) => `Columna ${i + 1}`));
                            setImportData(results.data.map((row: string[]) => {
                              const obj: any = {};
                              row.forEach((val, i) => obj[`Columna ${i + 1}`] = val);
                              return obj;
                            }));
                            autoMap(firstRow.map((_, i) => `Columna ${i + 1}`));
                          }
                        }
                      });
                    }}
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="bg-bg-tertiary p-4 rounded-lg border border-border">
                    <h4 className="mb-4">Mapeo de Columnas</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {['name', 'price', 'stock', 'category'].map(field => (
                        <div key={field} className="flex flex-col gap-1">
                          <label className="text-[10px] uppercase font-bold text-secondary">
                            {field === 'name' ? 'Nombre' : field === 'price' ? 'Precio' : field === 'stock' ? 'Stock' : 'Categoría'}
                          </label>
                          <select 
                            value={mapping[field] || ""} 
                            onChange={e => setMapping({...mapping, [field]: e.target.value})}
                            className="w-full"
                          >
                            <option value="">Seleccionar columna...</option>
                            {columns.map(col => <option key={col} value={col}>{col}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="fixed-table-container border border-border rounded-lg bg-bg-secondary" style={{maxHeight: '200px'}}>
                    <table className="text-xs">
                      <thead>
                        <tr>
                          {columns.map(col => <th key={col}>{col}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {importData.slice(0, 5).map((row, i) => (
                          <tr key={i}>
                            {columns.map(col => <td key={col} className="truncate max-w-[100px]">{row[col]}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <button className="btn btn-ghost" onClick={() => setImportData([])}>Atrás</button>
                    <button className="btn btn-primary px-8" onClick={handleImport}>
                      Cargar {importData.length} productos
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
