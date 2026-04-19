import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, 
  Phone, 
  MessageCircle, 
  Instagram, 
  Facebook, 
  MapPin, 
  Search, 
  Star,
  Menu,
  X,
  Send,
  Loader2,
  ArrowRight,
  Youtube,
  Globe
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { Product, Settings, Order } from '../types';
import { askAssistant } from '../lib/ai';

// Custom TikTok Icon as it's not in lucide-react
const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.06-2.89-.44-4.22-1.06-.07 3.5.03 7.01-.06 10.51-.14 3.93-3.66 7.4-7.65 7.02-3.11-.29-5.74-2.81-6.12-5.91-.49-3.23 1.52-6.52 4.67-7.39.46-.14.93-.21 1.41-.24v4.09c-.74.1-1.46.4-2.01.91-.79.74-1.06 1.86-.71 2.87.31 1.05 1.45 1.78 2.54 1.61 1.09-.16 1.83-1.18 1.83-2.27V.02z"/>
  </svg>
);

interface LandingPageProps {
  settings: Settings | null;
}

export default function LandingPage({ settings }: LandingPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPreloaderVisible, setIsPreloaderVisible] = useState(true);

  // Default values if settings not loaded
  const brandName = settings?.brandName || "Poderosa Ótica";
  const primaryColor = settings?.primaryColor || "#FE7BB0";
  const whatsappNumber = settings?.whatsapp || "5511999999999";
  const promoImage = settings?.promoBannerUrl || "https://i.imgur.com/SNXA0vD.jpeg";

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPreloaderVisible(false);
    }, 2500);

    const unsub = onSnapshot(collection(db, 'products'), (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(prods);
    });
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;
    
    const userMsg = userInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setUserInput('');
    setIsLoading(true);

    const context = `
      Loja: ${brandName}
      WhatsApp: ${whatsappNumber}
      Produtos: ${products.map(p => p.name).join(', ')}
      Promoção Atual: ${settings?.promoBannerUrl ? 'Temos um flyer promocional ativo.' : 'Sem flyers no momento.'}
      Endereço: ${settings?.address || 'Consulte o atendente'}
    `;

    const response = await askAssistant(userMsg, context, settings?.assistantPrompt);
    setChatMessages(prev => [...prev, { role: 'assistant', text: response }]);
    setIsLoading(false);
  };

  const finishOrder = async () => {
    if (cart.length === 0) return;
    
    const name = prompt("Qual seu nome completo?");
    if (!name) return;

    const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const orderItems = cart.map(item => `${item.quantity}x ${item.product.name} (R$ ${item.product.price})`).join('%0A');
    
    const whatsappMsg = `*Novo Pedido - ${brandName}*%0A%0A*Cliente:* ${name}%0A*Itens:*%0A${orderItems}%0A%0A*Total:* R$ ${total.toFixed(2)}%0A%0A_Enviado via Landing Page_`;
    
    // Log order to Firebase
    try {
      await addDoc(collection(db, 'orders'), {
        customerName: name,
        items: cart.map(item => ({ productName: item.product.name, quantity: item.quantity, price: item.product.price })),
        total,
        createdAt: serverTimestamp()
      } as Order);
    } catch (e) {
      console.error("Erro ao salvar pedido:", e);
    }

    const url = `https://wa.me/${whatsappNumber}?text=${whatsappMsg}`;
    window.open(url, '_blank');
    setCart([]);
    setIsCartOpen(false);
  };

  return (
    <div className="min-h-screen">
      {/* Preloader */}
      <AnimatePresence>
        {isPreloaderVisible && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
            style={{ background: 'linear-gradient(180deg, #FFF5F8 0%, #FFF0F5 100%)' }}
          >
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <div className="w-48 h-48 border-8 border-brand-pink/20 rounded-full flex items-center justify-center overflow-hidden">
                <motion.div 
                  initial={{ x: -200 }}
                  animate={{ x: 200 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="absolute w-full h-full bg-brand-pink/10 -skew-x-12"
                />
                <Star size={80} className="text-brand-pink animate-spin-slow" />
              </div>
              <motion.div 
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="mt-8 font-display text-2xl font-black text-brand-pink tracking-[0.2em] uppercase text-center"
              >
                PODEROSA ÓTICA
              </motion.div>
              <p className="text-[10px] font-bold text-gray-400 text-center tracking-widest mt-2">PREPARANDO SUA VISÃO...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white/30 backdrop-blur-md border-b border-brand-pink/10 px-6 py-4 flex justify-between items-center">
        <div className="font-display text-2xl font-black text-brand-pink">{brandName}</div>
        <div className="hidden md:flex gap-8 font-display text-sm font-bold">
          <a href="#home" className="hover:text-brand-pink transition-colors">INÍCIO</a>
          <a href="#produtos" className="hover:text-brand-pink transition-colors">PRODUTOS</a>
          <a href="#promo" className="hover:text-brand-pink transition-colors">OFERTA</a>
          <a href="#contato" className="hover:text-brand-pink transition-colors">CONTATO</a>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setIsCartOpen(true)} className="p-2 relative hover:scale-110 transition-transform">
            <ShoppingBag size={24} />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-brand-pink text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </button>
          <button className="md:hidden"><Menu size={24}/></button>
        </div>
      </nav>

      {/* Hero Section - Promo Image Focus */}
      <section id="home" className="pt-24 pb-12 px-6">
        <div className="max-w-7xl mx-auto pink-gradient rounded-[2rem] overflow-hidden relative min-h-[600px] md:min-h-[750px] flex flex-col md:flex-row items-center">
          {/* Decorative Star */}
          <div className="absolute top-10 right-10 md:right-20 animate-spin-slow text-black opacity-10">
            <Star size={180} fill="currentColor" stroke="none" />
          </div>
          <div className="absolute -bottom-10 -left-10 text-white opacity-20">
            <Star size={240} fill="currentColor" stroke="none" />
          </div>

          <div className="flex-1 p-8 md:p-16 z-10 text-center md:text-left">
             <motion.div 
               initial={{ x: -50, opacity: 0 }}
               animate={{ x: 0, opacity: 1 }}
               className="inline-block bg-white text-brand-pink px-4 py-1 rounded-full font-black text-xs mb-6 uppercase tracking-widest"
             >
               Promoção em destaque
             </motion.div>
             <motion.h1 
               initial={{ y: 50, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               className="text-4xl md:text-7xl font-black leading-tight text-black mb-6 uppercase"
             >
               Sua Ótica <br />
               <span className="text-white">Favorita</span>
             </motion.h1>
             <p className="font-display text-lg md:text-xl font-bold tracking-tight mb-8">
               ESTILO E CONFORTO EM UM SÓ LUGAR <br />
               <span className="font-sans text-sm md:text-base font-normal normal-case opacity-80 md:max-w-md block mt-4">
                 Confira os modelos exclusivos que acabaram de chegar em nossa vitrine especial.
               </span>
             </p>
             <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <a href={`https://wa.me/${whatsappNumber}`} className="bg-black text-white px-8 py-4 rounded-full font-display font-black hover:bg-white hover:text-black transition-all flex items-center justify-center gap-2 group shadow-lg">
                  FALE COM UM ESPECIALISTA <MessageCircle />
                </a>
                <a href="#produtos" className="bg-white/20 backdrop-blur-md border border-white/30 text-white px-8 py-4 rounded-full font-display font-black hover:bg-white hover:text-black transition-all flex items-center justify-center gap-2">
                  VER VITRINE <ShoppingBag />
                </a>
             </div>
             
             {/* Redes Sociais Expressas */}
             <div className="mt-12 flex justify-center md:justify-start gap-4">
                {settings?.instagram && <a href={settings.instagram} className="text-black hover:text-white transition-colors"><Instagram size={20}/></a>}
                {settings?.facebook && <a href={settings.facebook} className="text-black hover:text-white transition-colors"><Facebook size={20}/></a>}
                {settings?.tiktok && <a href={settings.tiktok} className="text-black hover:text-white transition-colors"><TikTokIcon /></a>}
                {settings?.youtube && <a href={settings.youtube} className="text-black hover:text-white transition-colors"><Youtube size={20}/></a>}
             </div>
          </div>

          <div className="flex-1 w-full h-full relative z-10 flex justify-center items-center p-8">
             <motion.div 
               initial={{ scale: 0.9, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               className="relative border-[10px] border-white p-2 bg-white shadow-2xl overflow-hidden max-w-[550px] w-full"
             >
                <img 
                  src={promoImage} 
                  alt="Promoção Poderosa Ótica" 
                  className="w-full h-auto hover:scale-105 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 right-4 bg-black text-white p-4 rounded-full flex flex-col items-center leading-none">
                  <span className="text-[10px] font-black uppercase">A partir de</span>
                  <span className="text-lg font-black tracking-tighter">OFERTA</span>
                </div>
             </motion.div>
          </div>
        </div>
      </section>

      {/* Promotion Area (Mandatory Image) */}
      <section id="promo" className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-12 items-center">
          <div className="flex-1">
             <div className="relative border-8 border-brand-pink p-2 bg-white -rotate-2 shadow-2xl">
                <img 
                  src={promoImage} 
                  alt="Promoção Especial" 
                  className="w-full h-auto"
                  referrerPolicy="no-referrer"
                />
             </div>
          </div>
          <div className="flex-1 space-y-8">
            <h2 className="text-5xl md:text-7xl font-black leading-none">
              OFERTA <br />
              <span className="text-brand-pink">IMPERDÍVEL</span>
            </h2>
            <p className="text-xl text-gray-600">
              Não perca esta oportunidade! Garanta seu óculos completo com as cores e o estilo da estação. Promoção válida por tempo limitado.
            </p>
            <a href={`https://wa.me/${whatsappNumber}?text=Quero aproveitar a promoção do flyer!`} className="inline-flex bg-brand-pink text-white px-10 py-5 rounded-full font-display font-black text-xl hover:scale-105 transition-transform items-center gap-3">
              GARANTIR AGORA <MessageCircle />
            </a>
          </div>
        </div>
      </section>

      {/* Shop / Products Grid */}
      <section id="produtos" className="py-20 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-4xl font-black">NOSSA VITRINE</h2>
              <p className="text-gray-500 mt-2 lowercase">Armações e óculos selecionados para você</p>
            </div>
            <div className="hidden md:flex gap-4">
              <span className="w-12 h-1 bg-black"></span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {products.length === 0 ? (
              <div className="col-span-4 py-20 text-center text-gray-400">
                Aguardando produtos serem cadastrados no Admin...
              </div>
            ) : (
              products.map((product) => (
                <div key={product.id} className="group relative">
                  <div className="aspect-[4/5] bg-gray-100 overflow-hidden relative border-2 border-transparent group-hover:border-brand-pink transition-all">
                    <img 
                      src={product.imageUrl} 
                      alt={product.name} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-4 left-4 bg-black text-white text-[10px] font-bold px-2 py-1 uppercase">
                      {product.category || 'Nova Coleção'}
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-black">{product.name}</h3>
                      <p className="text-sm text-gray-500">R$ {product.price.toFixed(2)}</p>
                    </div>
                    <button 
                      onClick={() => addToCart(product)}
                      className="p-3 bg-black text-white rounded-full hover:bg-brand-pink transition-colors"
                    >
                      <ShoppingBag size={20} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Por que Poderosa? / Benefícios */}
      <section className="py-24 px-6 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-pink/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-pink/10 blur-[80px] rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="max-w-7xl mx-auto relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h2 className="text-5xl md:text-7xl font-black mb-6 text-black">POR QUE <span className="text-brand-pink">PODEROSA</span>?</h2>
            <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto font-display font-medium">
              Muito mais que uma ótica — especialistas em saúde visual com atendimento humanizado em Nova Iguaçu.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Search size={30} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">EXAME GRÁTIS</h3>
              <p className="text-gray-600 text-lg">Exame computadorizado gratuito com a compra do kit. Cuide da sua visão sem custo extra.</p>
            </motion.div>

            {/* Card 2 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Loader2 className="animate-spin-slow" size={30} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">ÓCULOS EM 1 HORA</h3>
              <p className="text-gray-600 text-lg">Óculos prontos em até 1 hora para modelos do estoque. Saia enxergando melhor no mesmo dia!</p>
            </motion.div>

            {/* Card 3 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Star size={30} fill="currentColor" />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">10X SEM JUROS</h3>
              <p className="text-gray-600 text-lg">Parcelamento em todos os cartões. Aceitamos Pix, débito e crédito. Compre com facilidade!</p>
            </motion.div>

            {/* Card 4 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Globe size={30} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">ANTI LUZ AZUL</h3>
              <p className="text-gray-600 text-lg">Lentes com filtro para quem usa celular e computador. Menos cansaço visual no dia a dia.</p>
            </motion.div>

            {/* Card 5 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Search size={30} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">QUALIDADE TOTAL</h3>
              <p className="text-gray-600 text-lg">Marcas de qualidade com garantia em todos os produtos. Antirreflexo e tratamentos especiais.</p>
            </motion.div>

            {/* Card 6 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
              className="bg-white/40 backdrop-blur-md border border-brand-pink/10 p-8 rounded-3xl hover:bg-white/60 transition-all text-left group shadow-sm"
            >
              <div className="w-14 h-14 bg-brand-pink text-white rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <ShoppingBag size={30} strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-black mb-3 text-black">ATENDIMENTO HUMANO</h3>
              <p className="text-gray-600 text-lg">Equipe treinada para ajudar você a escolher o modelo ideal para seu rosto e estilo de vida.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer / Contact */}
      <footer id="contato" className="pt-20 pb-10 border-t border-brand-pink/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-20">
            <div className="col-span-1 md:col-span-2">
              <div className="font-display text-4xl font-black text-brand-pink mb-6 uppercase">{brandName}</div>
              <p className="text-gray-500 max-w-sm">
                Comprometidos com a saúde dos seus olhos e o estilo do seu rosto. Venha nos visitar ou fale conosco online.
              </p>
              <div className="flex gap-4 mt-8">
                {settings?.instagram && <a href={settings.instagram} className="p-3 bg-gray-100 rounded-full hover:bg-brand-pink hover:text-white transition-all"><Instagram /></a>}
                {settings?.facebook && <a href={settings.facebook} className="p-3 bg-gray-100 rounded-full hover:bg-brand-pink hover:text-white transition-all"><Facebook /></a>}
                {settings?.tiktok && <a href={settings.tiktok} className="p-3 bg-gray-100 rounded-full hover:bg-brand-pink hover:text-white transition-all fill-current"><TikTokIcon /></a>}
                {settings?.youtube && <a href={settings.youtube} className="p-3 bg-gray-100 rounded-full hover:bg-brand-pink hover:text-white transition-all"><Youtube /></a>}
                <a href={`tel:${settings?.phone}`} className="p-3 bg-gray-100 rounded-full hover:bg-brand-pink hover:text-white transition-all"><Phone /></a>
              </div>
            </div>
            <div>
              <h4 className="font-black mb-6 uppercase">CONTATO</h4>
              <ul className="space-y-4 text-gray-600">
                <li className="flex items-start gap-3"><MapPin size={20} className="text-brand-pink flex-shrink-0" /> {settings?.address || 'Endereço Indisponível'}</li>
                <li className="flex items-center gap-3"><Phone size={20} className="text-brand-pink flex-shrink-0" /> {settings?.phone || 'Telefone Indisponível'}</li>
                <li className="flex items-center gap-3"><MessageCircle size={20} className="text-brand-pink flex-shrink-0" /> {settings?.whatsapp || 'WhatsApp Indisponível'}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-black mb-6 uppercase">LOCALIZAÇÃO</h4>
              <div className="w-full h-40 bg-gray-100 rounded-2xl overflow-hidden grayscale brightness-90 border-2 border-gray-200">
                 {/* No real map without API key, but placeholder button to maps */}
                 <a 
                   href={settings?.mapUrl || 'https://maps.google.com'} 
                   target="_blank" 
                   rel="noreferrer"
                   className="w-full h-full flex flex-col items-center justify-center gap-2 hover:bg-gray-200 transition-colors"
                 >
                    <MapPin />
                    <span className="text-xs font-bold font-display">VER NO GOOGLE MAPS</span>
                 </a>
              </div>
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 py-8 border-t border-gray-50">
            <div className="text-[10px] font-bold text-gray-300 tracking-widest uppercase">
              © {new Date().getFullYear()} {brandName} — TODOS OS DIREITOS RESERVADOS.
            </div>
            <Link 
              to="/admin" 
              className="text-[10px] font-bold text-gray-300 hover:text-brand-pink tracking-widest uppercase transition-colors"
            >
              Área Administrativa
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-4 z-40">
        {/* AI Assistant Button */}
        <button 
          onClick={() => setIsAssistantOpen(true)}
          className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all group"
        >
          <Loader2 className={`animate-spin-slow ${isLoading ? 'opacity-100' : 'opacity-40'}`} />
          <span className="absolute -top-1 -right-1 bg-brand-pink text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">IA</span>
        </button>
        {/* WhatsApp Button */}
        <a 
          href={`https://wa.me/${whatsappNumber}`}
          className="w-14 h-14 bg-brand-pink text-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all"
        >
          <MessageCircle size={30} fill="currentColor" />
        </a>
      </div>

      {/* Assistant Modal */}
      <AnimatePresence>
        {isAssistantOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-[350px] max-w-[90vw] h-[500px] bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl z-50 flex flex-col border border-brand-pink/10 overflow-hidden"
          >
            <div className="p-5 pink-gradient flex justify-between items-center text-black font-display">
               <span className="font-black text-lg">PODEROSA ASSISTENTE</span>
               <button onClick={() => setIsAssistantOpen(false)}><X size={24} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-brand-pink/5">
               {chatMessages.length === 0 && (
                 <div className="text-center text-gray-400 text-sm mt-10">
                    Olá! Sou a assistente IA da Poderosa Ótica. Como posso te ajudar com seus novos óculos hoje?
                 </div>
               )}
               {chatMessages.map((msg, i) => (
                 <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-brand-pink text-white' : 'bg-white border border-gray-100 text-black shadow-sm'}`}>
                      {msg.text}
                    </div>
                 </div>
               ))}
               {isLoading && (
                 <div className="flex justify-start">
                   <div className="p-3 rounded-2xl bg-white border border-gray-100 animate-pulse">...</div>
                 </div>
               )}
            </div>
            <div className="p-4 border-t border-gray-100 flex gap-2">
               <input 
                 value={userInput}
                 onChange={(e) => setUserInput(e.target.value)}
                 onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                 placeholder="Digite sua dúvida..."
                 className="flex-1 text-sm bg-gray-100 border-none rounded-full px-4 focus:ring-2 focus:ring-brand-pink outline-none"
               />
               <button 
                 onClick={handleSendMessage}
                 disabled={isLoading}
                 className="p-2 bg-black text-white rounded-full hover:scale-105 active:scale-95 disabled:opacity-50"
               >
                 <Send size={18} />
               </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Overlay */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex justify-end"
          >
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-md bg-white/95 backdrop-blur-xl h-full flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center font-display">
                <span className="font-black text-2xl uppercase">SEU CARRINHO</span>
                <button onClick={() => setIsCartOpen(false)}><X size={32}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                    <ShoppingBag size={64} opacity={0.2} />
                    <p className="font-bold">Seu carrinho está vazio.</p>
                    <button onClick={() => setIsCartOpen(false)} className="text-brand-pink font-bold text-sm underline uppercase">Continuar Comprando</button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.product.id} className="flex gap-4 group">
                      <div className="w-24 h-24 bg-gray-100 rounded-xl overflow-hidden shrink-0">
                        <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 flex flex-col justify-center">
                        <h4 className="font-black uppercase">{item.product.name}</h4>
                        <p className="text-sm text-gray-500">R$ {item.product.price.toFixed(2)} x {item.quantity}</p>
                        <button onClick={() => removeFromCart(item.product.id)} className="text-[10px] font-bold text-red-500 uppercase mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Remover</button>
                      </div>
                      <div className="font-bold">
                        R$ {(item.product.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))
                )}
              </div>
              {cart.length > 0 && (
                <div className="p-6 border-t border-gray-100 space-y-4">
                  <div className="flex justify-between font-display text-2xl font-black">
                    <span>TOTAL</span>
                    <span>R$ {cart.reduce((s, i) => s + i.product.price * i.quantity, 0).toFixed(2)}</span>
                  </div>
                  <button 
                    onClick={finishOrder}
                    className="w-full bg-black text-white py-5 rounded-2xl font-display font-black text-xl hover:bg-brand-pink transition-colors flex items-center justify-center gap-3"
                  >
                    FINALIZAR NO WHATSAPP <MessageCircle />
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
