import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  Settings as SettingsIcon, 
  ShoppingBag, 
  Image as ImageIcon,
  LogOut,
  Save,
  Check,
  AlertCircle,
  Link as LinkIcon
} from 'lucide-react';
import { db, auth, logout } from '../lib/firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  query,
  orderBy
} from 'firebase/firestore';
import { Product, Settings, Order } from '../types';
import { onAuthStateChanged } from 'firebase/auth';

interface AdminPageProps {
  settings: Settings | null;
}

export default function AdminPage({ settings }: AdminPageProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'products' | 'settings' | 'orders'>('products');

  // Product Form
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    imageUrl: '',
    category: 'Armações',
    stock: 10
  });

  // Settings Form
  const [editSettings, setEditSettings] = useState<Settings>({
    brandName: 'Poderosa Ótica',
    whatsapp: '',
    phone: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    youtube: '',
    address: '',
    mapUrl: '',
    promoBannerUrl: '',
    primaryColor: '#FE7BB0',
    secondaryColor: '#000000',
    assistantPrompt: ''
  });

  useEffect(() => {
    // Check if previously authenticated in this session
    const savedAuth = sessionStorage.getItem('admin_auth');
    if (savedAuth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    
    const unsubProds = onSnapshot(query(collection(db, 'products'), orderBy('name')), (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });

    const unsubOrders = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), (snap) => {
      setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    });

    if (settings) {
      setEditSettings(settings);
    }

    return () => {
      unsubProds();
      unsubOrders();
    };
  }, [isAuthenticated, settings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        sessionStorage.setItem('admin_auth', 'true');
      } else {
        setIsAuthenticated(false);
        sessionStorage.removeItem('admin_auth');
      }
    });
    return () => unsub();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const email = loginForm.username.includes('@') ? loginForm.username : `${loginForm.username}@poderosa.com`;
      await signInWithEmailAndPassword(auth, email, loginForm.password);
    } catch (error: any) {
      console.error("Login error:", error);
      alert("Erro ao entrar: " + (error.code === 'auth/user-not-found' ? "Usuário não cadastrado no Firebase." : "Credenciais inválidas."));
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.imageUrl) {
      alert("Preencha os campos obrigatórios (Nome, Preço, URL Imagem)");
      return;
    }
    await addDoc(collection(db, 'products'), newProduct);
    setNewProduct({ name: '', description: '', price: 0, imageUrl: '', category: 'Armações', stock: 10 });
    alert("Produto adicionado!");
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm("Deseja excluir este produto?")) {
      await deleteDoc(doc(db, 'products', id));
    }
  };

  const handleSaveSettings = async () => {
    await setDoc(doc(db, 'settings', 'global'), editSettings);
    alert("Configurações salvas!");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6">
          <div className="font-display text-3xl font-black text-brand-pink">ADMIN PODEROSA</div>
          <p className="text-gray-500">Acesse com suas credenciais de administrador.</p>
          
          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase">Usuário</label>
              <input 
                type="text"
                value={loginForm.username}
                onChange={e => setLoginForm({...loginForm, username: e.target.value})}
                className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                placeholder="admin..."
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase">Senha</label>
              <input 
                type="password"
                value={loginForm.password}
                onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                placeholder="••••••••"
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-brand-pink transition-colors mt-4"
            >
              ENTRAR NO PAINEL
            </button>
          </form>
          
          <Link to="/" className="block text-xs font-bold text-gray-400 hover:text-black uppercase">Voltar para o site</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col p-6 space-y-8">
        <div className="font-display text-xl font-black text-brand-pink">PAINEL ADMIN</div>
        <nav className="flex-1 space-y-2">
          <button 
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'products' ? 'bg-brand-pink text-white' : 'hover:bg-gray-100 text-gray-500'}`}
          >
            <ShoppingBag size={20} /> PRODUTOS
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'settings' ? 'bg-brand-pink text-white' : 'hover:bg-gray-100 text-gray-500'}`}
          >
            <SettingsIcon size={20} /> CONFIGS
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'orders' ? 'bg-brand-pink text-white' : 'hover:bg-gray-100 text-gray-500'}`}
          >
            <ShoppingBag size={20} /> PEDIDOS
          </button>
        </nav>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-red-500 hover:bg-red-50 transition-all"
        >
          <LogOut size={20} /> SAIR
        </button>
      </aside>

      {/* Content Area */}
      <main className="flex-1 p-10 overflow-y-auto">
        {activeTab === 'products' && (
          <div className="space-y-10">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-black">GERENCIAR PRODUTOS</h1>
              <div className="text-sm font-bold text-gray-400">{products.length} itens cadastrados</div>
            </div>

            {/* Add Form */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase">Nome do Óculos *</label>
                  <input 
                    value={newProduct.name}
                    onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase">Catálogo / Categoria</label>
                  <select 
                    value={newProduct.category}
                    onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                  >
                    <option>Armações</option>
                    <option>Óculos de Sol</option>
                    <option>Infantil</option>
                    <option>Promoção</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Preço (R$) *</label>
                    <input 
                      type="number"
                      value={newProduct.price}
                      onChange={e => setNewProduct({...newProduct, price: parseFloat(e.target.value)})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Estoque</label>
                    <input 
                      type="number"
                      value={newProduct.stock}
                      onChange={e => setNewProduct({...newProduct, stock: parseInt(e.target.value)})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase">URL da Imagem Externa *</label>
                  <input 
                    value={newProduct.imageUrl}
                    onChange={e => setNewProduct({...newProduct, imageUrl: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase">Resumo / Descrição</label>
                  <textarea 
                    value={newProduct.description}
                    onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1 h-[100px]"
                  />
                </div>
                <button 
                  onClick={handleAddProduct}
                  className="w-full bg-black text-white py-4 rounded-xl font-black hover:bg-brand-pink transition-all flex items-center justify-center gap-2"
                >
                  <Plus /> ADICIONAR PRODUTO
                </button>
              </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map(prod => (
                <div key={prod.id} className="bg-white p-4 rounded-2xl border border-gray-100 flex gap-4 group">
                  <div className="w-24 h-24 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                    <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-black text-sm uppercase">{prod.name}</h4>
                      <p className="text-xs text-brand-pink font-bold">R$ {prod.price.toFixed(2)}</p>
                    </div>
                    <button 
                      onClick={() => handleDeleteProduct(prod.id)}
                      className="text-red-500 hover:text-red-700 transition-colors self-end"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-10 max-w-4xl">
            <h1 className="text-3xl font-black">CONFIGURAÇÕES GERAIS</h1>
            
            <div className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100 space-y-10">
              {/* Branding */}
              <section className="space-y-6">
                <div className="flex items-center gap-2 text-brand-pink">
                  <SettingsIcon size={20} />
                  <h3 className="font-black uppercase tracking-widest text-sm">Identidade da Marca</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Nome da Ótica</label>
                    <input 
                      value={editSettings.brandName}
                      onChange={e => setEditSettings({...editSettings, brandName: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Flyer Promoção (URL)</label>
                    <input 
                      value={editSettings.promoBannerUrl}
                      onChange={e => setEditSettings({...editSettings, promoBannerUrl: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                      placeholder="https://i.imgur.com/..."
                    />
                  </div>
                </div>
              </section>

              {/* Contacts */}
              <section className="space-y-6">
                <div className="flex items-center gap-2 text-brand-pink">
                  <Plus size={20} />
                  <h3 className="font-black uppercase tracking-widest text-sm">Contatos e Redes Sociais</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">WhatsApp (Apenas Números)</label>
                    <input 
                      value={editSettings.whatsapp}
                      onChange={e => setEditSettings({...editSettings, whatsapp: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Instagram (URL)</label>
                    <input 
                      value={editSettings.instagram}
                      onChange={e => setEditSettings({...editSettings, instagram: e.target.value})}
                     className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Facebook (URL)</label>
                    <input 
                      value={editSettings.facebook}
                      onChange={e => setEditSettings({...editSettings, facebook: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">TikTok (URL)</label>
                    <input 
                      value={editSettings.tiktok}
                      onChange={e => setEditSettings({...editSettings, tiktok: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">YouTube (URL)</label>
                    <input 
                      value={editSettings.youtube}
                      onChange={e => setEditSettings({...editSettings, youtube: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase">Telefone</label>
                    <input 
                      value={editSettings.phone}
                      onChange={e => setEditSettings({...editSettings, phone: e.target.value})}
                      className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase">Instruções para o Assistente IA</label>
                  <textarea 
                    value={editSettings.assistantPrompt}
                    onChange={e => setEditSettings({...editSettings, assistantPrompt: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1 h-[150px]"
                    placeholder="Ex: Você é um vendedor especializado em óculos de luxo..."
                  />
                </div>
                <div>
                   <label className="text-[10px] font-black text-gray-400 uppercase">Endereço Completo</label>
                   <input 
                     value={editSettings.address}
                     onChange={e => setEditSettings({...editSettings, address: e.target.value})}
                     className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                   />
                </div>
                <div>
                   <label className="text-[10px] font-black text-gray-400 uppercase">Google Maps URL</label>
                   <input 
                     value={editSettings.mapUrl}
                     onChange={e => setEditSettings({...editSettings, mapUrl: e.target.value})}
                     className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 mt-1"
                   />
                </div>
              </section>

              <button 
                onClick={handleSaveSettings}
                className="w-full bg-brand-pink text-white py-5 rounded-2xl font-black text-lg hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
              >
                <Save /> SALVAR CONFIGURAÇÕES
              </button>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-10">
            <h1 className="text-3xl font-black">LOG DE PEDIDOS</h1>
            <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm">
               <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr className="font-display text-[10px] font-black text-gray-400 uppercase">
                      <th className="px-6 py-4">Data</th>
                      <th className="px-6 py-4">Cliente</th>
                      <th className="px-6 py-4">Itens</th>
                      <th className="px-6 py-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold text-gray-400">
                          {order.createdAt?.toDate().toLocaleString()}
                        </td>
                        <td className="px-6 py-4 font-black text-sm uppercase">{order.customerName}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {order.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-brand-pink">R$ {order.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
