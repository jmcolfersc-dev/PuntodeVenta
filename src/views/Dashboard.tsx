import { useState, useEffect } from "react";
import { collection, query, getDocs, orderBy, QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { TrendingUp, ShoppingBag, DollarSign } from "lucide-react";

export function Dashboard() {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    productsCount: 0,
    customersCount: 0
  });

  useEffect(() => {
    // Basic stats fetch (real app would have more complex queries)
    const fetchStats = async () => {
      // Products count
      const productsSnap = await getDocs(collection(db, "products"));
      
      // Sales stats
      const salesQuery = query(collection(db, "sales"), orderBy("timestamp", "desc"));
      const salesSnap = await getDocs(salesQuery);
      
      let total = 0;
      salesSnap.forEach((doc: QueryDocumentSnapshot) => {
        total += doc.data().total || 0;
      });

      setStats({
        totalSales: total,
        totalOrders: salesSnap.size,
        productsCount: productsSnap.size,
        customersCount: 12 // Placeholder
      });
    };

    fetchStats();
  }, []);

  return (
    <div className="page-container">
      <h1 className="mb-8">Panel de Control</h1>
      
      <div className="grid grid-cols-3 mt-4">
        <div className="card">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-secondary text-sm">Ventas Totales</p>
              <h2 className="text-2xl font-bold">${stats.totalSales.toLocaleString()}</h2>
            </div>
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-secondary text-sm">Ordenes</p>
              <h2 className="text-2xl font-bold">{stats.totalOrders}</h2>
            </div>
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <ShoppingBag size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-secondary text-sm">Productos</p>
              <h2 className="text-2xl font-bold">{stats.productsCount}</h2>
            </div>
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-8">
        <h3 className="mb-4">Ventas Recientes</h3>
        <p className="text-secondary">Próximamente... Listado de ventas en tiempo real.</p>
      </div>
    </div>
  );
}
