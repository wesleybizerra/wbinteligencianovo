import { useState, useEffect, useRef, FormEvent } from "react";
import { 
  Sparkles, 
  Lock, 
  Instagram, 
  Youtube, 
  Image as ImageIcon, 
  Tag, 
  Calculator, 
  TrendingUp, 
  Cpu, 
  FileText, 
  Briefcase, 
  MessageSquare, 
  Hash, 
  RefreshCw,
  Coins,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  ChevronRight,
  Copy,
  Check,
  Settings,
  AlertCircle,
  Users,
  ArrowRight,
  ShieldAlert,
  DollarSign,
  Share2,
  ExternalLink,
  Clock,
  Download,
  Printer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User, ToolDefinition, CreditOption } from "./types";
import { toolsData } from "./toolsData";

// Helper to convert lucide icon names to JSX
const iconMap: Record<string, any> = {
  Sparkles,
  Lock,
  Instagram,
  Youtube,
  Image: ImageIcon,
  Tag,
  Calculator,
  TrendingUp,
  Cpu,
  FileText,
  Briefcase,
  MessageSquare,
  Hash,
  RefreshCw
};

function ToolIcon({ name, className = "w-5 h-5" }: { name: string; className?: string }) {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent className={className} />;
}

// Helper to point API requests to the relative backend path
const getApiUrl = (path: string): string => {
  return path;
};

// Custom fetch wrapper to support credentials forwarding
const apiFetch = async (urlPath: string, options: RequestInit = {}): Promise<Response> => {
  return fetch(getApiUrl(urlPath), {
    ...options,
    credentials: "include"
  });
};

export default function App() {
  // Auth state
  const [token, setToken] = useState<string | null>(localStorage.getItem("wb_token"));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authForm, setAuthForm] = useState({ username: "", email: "", password: "" });
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [referredBy, setReferredBy] = useState<string | null>(localStorage.getItem("wb_referred_by"));

  // Capture referral code on load
  useEffect(() => {
    // 1. Check URL query param first (?ref=...)
    const urlParams = new URLSearchParams(window.location.search);
    let refCode = urlParams.get("ref");

    // 2. Check path if no query param (e.g., /username)
    if (!refCode) {
      const pathName = window.location.pathname;
      const cleanPath = pathName.replace(/^\//, ""); // Remove leading slash
      
      const isAsset = /\.(png|jpg|jpeg|gif|svg|js|css|json|html|ico)$/i.test(cleanPath);
      const isExcluded = [
        "landing", "workspace", "store", "admin", "referrals", "api", "login", "register"
      ].includes(cleanPath.toLowerCase());
      
      if (cleanPath && !isAsset && !isExcluded) {
        refCode = cleanPath;
      }
    }

    if (refCode) {
      localStorage.setItem("wb_referred_by", refCode);
      setReferredBy(refCode);
      // Clean up URL to domain root keeping it beautiful
      try {
        const newUrl = window.location.origin;
        window.history.replaceState({}, document.title, newUrl);
      } catch (e) {}
    }
  }, []);

  // UI state
  const [activeTab, setActiveTab] = useState<"landing" | "workspace" | "store" | "admin" | "referrals">("landing");
  const [selectedTool, setSelectedTool] = useState<ToolDefinition | null>(null);
  const [toolInputs, setToolInputs] = useState<Record<string, string>>({});
  const [toolResult, setToolResult] = useState<any | null>(null);
  const [executing, setExecuting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "social" | "generators" | "utility">("all");

  // Admin state
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSearch, setAdminSearch] = useState("");

  // Custom Thumbnail Editor State
  const [thumbBgType, setThumbBgType] = useState<"gradient" | "solid" | "pattern">("gradient");
  const [thumbBgValue, setThumbBgValue] = useState("linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)");
  const [thumbTextColor, setThumbTextColor] = useState("#ffffff");
  const [thumbTextSize, setThumbTextSize] = useState(54);
  const [thumbTitleText, setThumbTitleText] = useState("TEXTO DA MINIATURA");
  const [thumbSubtitleText, setThumbSubtitleText] = useState("Subtítulo Exclusivo");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load user data if token exists
  useEffect(() => {
    if (token) {
      localStorage.setItem("wb_token", token);
      fetchUserData();
    } else {
      localStorage.removeItem("wb_token");
      setCurrentUser(null);
      if (activeTab !== "landing" && activeTab !== "store") {
        setActiveTab("landing");
      }
    }
  }, [token]);

  // Alert/Notification auto-dismiss
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Render canvas when thumbnail config changes or active tool is thumbnail
  useEffect(() => {
    if (selectedTool?.id === "thumbnail" && canvasRef.current) {
      drawThumbnailCanvas();
    }
  }, [selectedTool, thumbBgType, thumbBgValue, thumbTextColor, thumbTextSize, thumbTitleText, thumbSubtitleText, toolResult]);

  const fetchUserData = async () => {
    try {
      const response = await apiFetch("/api/auth/me", {
        headers: { "x-session-token": token || "" },
      });
      const data = await response.json();
      if (response.ok && data.user) {
        setCurrentUser(data.user);
        // If logged in and was on landing, switch to workspace
        if (activeTab === "landing") {
          setActiveTab("workspace");
        }
      } else {
        // Token expired or invalid
        handleLogout();
      }
    } catch (err) {
      console.error("Erro ao carregar usuário:", err);
    }
  };

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
    const body = authMode === "register" 
      ? { username: authForm.username, email: authForm.email, password: authForm.password, referredBy: referredBy || undefined }
      : { identifier: authForm.email, password: authForm.password }; // In login, 'email' field serves as username or email

    try {
      const response = await apiFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      
      let data: any;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const textError = await response.text();
        throw new Error(textError || `Erro do servidor: Status ${response.status}`);
      }

      if (response.ok && data.token) {
        setToken(data.token);
        setCurrentUser(data.user);
        setShowAuthModal(false);
        setAuthForm({ username: "", email: "", password: "" });
        
        if (authMode === "register") {
          localStorage.removeItem("wb_referred_by");
          setReferredBy(null);
        }

        const successMessage = authMode === "register" 
          ? (data.message ? `Cadastro realizado! Ganhou 300 créditos. ${data.message}` : "Cadastro realizado! Você ganhou 300 créditos!") 
          : "Login efetuado com sucesso!";
        showToast("success", successMessage);
        setActiveTab("workspace");
      } else {
        setAuthError((data.error || "Ocorreu um erro na autenticação.") + (data.detail ? ` (${data.detail})` : ""));
      }
    } catch (err: any) {
      console.error("Erro na autenticação:", err);
      setAuthError(err.message || "Erro de conexão com o servidor.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await apiFetch("/api/auth/logout", {
          method: "POST",
          headers: { "x-session-token": token },
        });
      }
    } catch (e) {}
    setToken(null);
    setCurrentUser(null);
    setSelectedTool(null);
    setToolResult(null);
    setActiveTab("landing");
    showToast("success", "Sessão encerrada.");
  };

  const fetchAdminUsers = async () => {
    setAdminLoading(true);
    try {
      const response = await apiFetch("/api/admin/users", {
        headers: { "x-session-token": token || "" },
      });
      const data = await response.json();
      if (response.ok && data.users) {
        setAdminUsers(data.users);
      } else {
        showToast("error", data.error || "Erro ao carregar usuários.");
      }
    } catch (err) {
      showToast("error", "Erro ao conectar ao servidor admin.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleAddCreditsAdmin = async (targetUserId: string, amount: number) => {
    try {
      const response = await apiFetch("/api/admin/add-credits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-session-token": token || "",
        },
        body: JSON.stringify({ targetUserId, amount }),
      });
      const data = await response.json();
      if (response.ok) {
        showToast("success", `Adicionados ${amount} créditos com sucesso!`);
        // Refresh local admin list
        setAdminUsers(prev => prev.map(u => u.id === targetUserId ? { ...u, credits: u.credits + amount } : u));
        // If current admin is the target, refresh credit state
        if (currentUser && currentUser.id === targetUserId) {
          setCurrentUser(prev => prev ? { ...prev, credits: prev.credits + amount } : null);
        }
      } else {
        showToast("error", data.error || "Erro ao adicionar créditos.");
      }
    } catch (err) {
      showToast("error", "Erro na requisição.");
    }
  };

  const executeTool = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      setShowAuthModal(true);
      return;
    }
    if (!selectedTool) return;

    // Client-side quick validate
    for (const field of selectedTool.fields) {
      if (!toolInputs[field.name] && field.defaultValue === undefined && field.defaultValue !== "") {
        // If field has no value and is required
        if (field.name !== "cost" && field.name !== "cpm" && field.name !== "impressions") {
          showToast("error", `Por favor, preencha o campo "${field.label}"`);
          return;
        }
      }
    }

    setExecuting(true);
    setToolResult(null);

    try {
      const response = await apiFetch("/api/tools/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-session-token": token,
        },
        body: JSON.stringify({
          toolId: selectedTool.id,
          params: toolInputs,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setToolResult(data.result);
        // Set dynamic title text for canvas if tool is thumbnail
        if (selectedTool.id === "thumbnail") {
          setThumbTitleText((toolInputs.text || "TEXTO IMPACTANTE").toUpperCase());
        }
        // Update user credits
        setCurrentUser(prev => prev ? { ...prev, credits: data.remainingCredits } : null);
        showToast("success", `Ferramenta executada! Consumidos ${data.consumedCredits} créditos.`);
      } else {
        showToast("error", data.error || "Erro ao processar a ferramenta.");
      }
    } catch (err) {
      showToast("error", "Ocorreu um erro ao conectar com o servidor.");
    } finally {
      setExecuting(false);
    }
  };

  const showToast = (type: "success" | "error", text: string) => {
    setNotification({ type, text });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast("success", "Copiado para a área de transferência!");
  };

  const handleShare = () => {
    const refPath = currentUser ? `/${currentUser.username}` : "";
    const shareText = `WB Inteligência - O portal definitivo de ferramentas com IA! Gerador de nomes, bios, de redes sociais, títulos para YouTube, calculadora de CPM, prompts e muito mais. Cadastre-se e ganhe 300 créditos gratuitos de boas-vindas!\n\n👉 Acesse agora pelo meu link exclusivo: ${window.location.origin}${refPath}`;
    navigator.clipboard.writeText(shareText);
    showToast("success", "Mensagem promocional de convite copiada! Compartilhe com seus amigos e grupos no WhatsApp!");
  };

  // Draw customized canvas for Thumbnail Generator
  const drawThumbnailCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Background
    if (thumbBgType === "gradient") {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      if (thumbBgValue.includes("#4f46e5")) {
        // Indigo / Purple
        grad.addColorStop(0, "#312e81");
        grad.addColorStop(0.5, "#4338ca");
        grad.addColorStop(1, "#6d28d9");
      } else if (thumbBgValue.includes("#06b6d4")) {
        // Cyan / Dark Blue
        grad.addColorStop(0, "#020617");
        grad.addColorStop(0.5, "#0f172a");
        grad.addColorStop(1, "#0891b2");
      } else if (thumbBgValue.includes("#f97316")) {
        // Orange / Red
        grad.addColorStop(0, "#451a03");
        grad.addColorStop(0.5, "#c2410c");
        grad.addColorStop(1, "#dc2626");
      } else {
        // Dark Gray
        grad.addColorStop(0, "#0f172a");
        grad.addColorStop(1, "#1e293b");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (thumbBgType === "solid") {
      ctx.fillStyle = thumbBgValue === "chumbo" ? "#0f172a" : "#1e1b4b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      // Abstract Pattern
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(99, 102, 241, 0.15)";
      ctx.lineWidth = 2;
      for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 200, canvas.height);
        ctx.stroke();
      }
    }

    // 2. Add Decorative glow lights
    ctx.shadowColor = "#4338ca";
    ctx.shadowBlur = 80;
    ctx.fillStyle = "rgba(99, 102, 241, 0.25)";
    ctx.beginPath();
    ctx.arc(canvas.width - 200, canvas.height / 2, 300, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // reset shadow

    // 3. Add Tech Grid Pattern
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    for (let x = 0; x < canvas.width; x += 30) {
      for (let y = 0; y < canvas.height; y += 30) {
        if ((x + y) % 60 === 0) {
          ctx.fillRect(x, y, 4, 4);
        }
      }
    }

    // Removed watermark as requested
    
    // 5. Draw Title text
    ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
    ctx.shadowBlur = 15;
    ctx.fillStyle = thumbTextColor;
    ctx.font = `bold ${thumbTextSize}px 'Outfit', sans-serif`;

    // Wrapping title text
    const words = thumbTitleText.split(" ");
    let line = "";
    let lines = [];
    const maxWidth = 750;
    const xPos = 50;
    let yPos = canvas.height / 2 - 20;

    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + " ";
      let metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        lines.push(line);
        line = words[n] + " ";
      } else {
        line = testLine;
      }
    }
    lines.push(line);

    // Draw lines with background highlight capsule for legibility
    lines.forEach((l, index) => {
      const textMetrics = ctx.measureText(l.trim());
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillRect(xPos - 10, yPos - thumbTextSize + 10, textMetrics.width + 20, thumbTextSize + 10);

      ctx.fillStyle = thumbTextColor;
      ctx.fillText(l.trim(), xPos, yPos);
      yPos += thumbTextSize + 15;
    });

    // 6. Draw Subtitle with neon background pill
    const subText = thumbSubtitleText.toUpperCase();
    ctx.font = "bold 24px 'Outfit', sans-serif";
    const subMetrics = ctx.measureText(subText);
    
    ctx.fillStyle = "#06b6d4"; // Cyan neon color
    ctx.fillRect(50, yPos, subMetrics.width + 30, 42);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#000000";
    ctx.fillText(subText, 65, yPos + 30);
  };

  const downloadThumbnail = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `wb_thumbnail_${Date.now()}.png`;
    link.href = url;
    link.click();
    showToast("success", "Thumbnail baixada com sucesso como PNG de alta resolução!");
  };

  const printCV = () => {
    window.print();
  };

  // Filtering tools list
  const filteredTools = toolsData.filter(tool => {
    if (categoryFilter === "all") return true;
    return tool.category === categoryFilter;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-indigo-600 selection:text-white antialiased">
      
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-900/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo */}
          <div 
            onClick={() => { setSelectedTool(null); setToolResult(null); setActiveTab("landing"); }} 
            className="flex items-center gap-3 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-0.5 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
              WB inteligência
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <button 
              onClick={() => { setSelectedTool(null); setToolResult(null); setActiveTab("landing"); }}
              className={`text-sm font-medium transition-colors ${activeTab === "landing" ? "text-indigo-400 font-semibold" : "text-slate-400 hover:text-slate-100"}`}
            >
              Início
            </button>
            <button 
              onClick={() => {
                if (!token) {
                  setAuthMode("register");
                  setShowAuthModal(true);
                } else {
                  setActiveTab("workspace");
                }
              }}
              className={`text-sm font-medium transition-colors ${activeTab === "workspace" ? "text-indigo-400 font-semibold" : "text-slate-400 hover:text-slate-100"}`}
            >
              Workspace
            </button>
            <button 
              onClick={() => setActiveTab("store")}
              className={`text-sm font-medium transition-colors ${activeTab === "store" ? "text-indigo-400 font-semibold" : "text-slate-400 hover:text-slate-100"}`}
            >
              Comprar Créditos
            </button>
            {currentUser && (
              <button 
                onClick={() => setActiveTab("referrals")}
                className={`text-sm font-medium transition-colors ${activeTab === "referrals" ? "text-indigo-400 font-semibold" : "text-slate-400 hover:text-slate-100"}`}
              >
                Ganhe Créditos
              </button>
            )}
            {(currentUser?.email === "wesleybizerra@hotmail.com" || currentUser?.email === "wesleybizerra1@gmail.com") && (
              <button 
                onClick={() => { setActiveTab("admin"); fetchAdminUsers(); }}
                className={`text-sm font-medium transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/40 border border-red-900/50 text-red-400 hover:bg-red-950/60 ${activeTab === "admin" ? "bg-red-900/30 border-red-700 text-red-300 font-semibold" : ""}`}
              >
                <ShieldAlert className="w-4 h-4" />
                Painel Admin
              </button>
            )}
          </nav>

          {/* User Section & Action Buttons */}
          <div className="hidden md:flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-4">
                {/* Credit balance badge */}
                <div 
                  onClick={() => setActiveTab("store")}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950/40 border border-indigo-800/60 hover:bg-indigo-900/40 transition-all cursor-pointer group shadow-inner"
                >
                  <Coins className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-indigo-200">
                    {currentUser.credits.toLocaleString("pt-BR")} <span className="text-indigo-400">créditos</span>
                  </span>
                </div>

                {/* User details */}
                <div className="flex items-center gap-2 border-l border-slate-900 pl-4">
                  <span className="text-sm font-semibold text-slate-300">
                    {currentUser.username}
                  </span>
                  <button 
                    onClick={handleLogout}
                    title="Sair"
                    className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-all"
                  >
                    <LogOut className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => { setAuthMode("login"); setShowAuthModal(true); }}
                  className="text-sm font-medium text-slate-400 hover:text-slate-100 transition-colors px-3 py-1.5"
                >
                  Entrar
                </button>
                <button 
                  onClick={() => { setAuthMode("register"); setShowAuthModal(true); }}
                  className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20"
                >
                  Criar Conta
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-3">
            {currentUser && (
              <div 
                onClick={() => setActiveTab("store")}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-950/50 border border-indigo-900/50 text-xs font-semibold text-indigo-300"
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentUser.credits}</span>
              </div>
            )}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-400 hover:text-slate-100 focus:outline-none rounded-lg hover:bg-slate-900 transition-all"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Menu Backdrop & Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden fixed top-18 inset-x-0 bg-slate-950 border-b border-slate-900 z-40 px-4 py-6 flex flex-col gap-4 shadow-xl"
          >
            <button 
              onClick={() => { setActiveTab("landing"); setSelectedTool(null); setMobileMenuOpen(false); }}
              className={`text-left py-2 px-3 rounded-lg text-base font-medium ${activeTab === "landing" ? "bg-slate-900 text-indigo-400" : "text-slate-400"}`}
            >
              Início
            </button>
            <button 
              onClick={() => {
                setMobileMenuOpen(false);
                if (!token) {
                  setAuthMode("register");
                  setShowAuthModal(true);
                } else {
                  setActiveTab("workspace");
                }
              }}
              className={`text-left py-2 px-3 rounded-lg text-base font-medium ${activeTab === "workspace" ? "bg-slate-900 text-indigo-400" : "text-slate-400"}`}
            >
              Workspace
            </button>
            <button 
              onClick={() => { setActiveTab("store"); setMobileMenuOpen(false); }}
              className={`text-left py-2 px-3 rounded-lg text-base font-medium ${activeTab === "store" ? "bg-slate-900 text-indigo-400" : "text-slate-400"}`}
            >
              Comprar Créditos
            </button>
            {currentUser && (
              <button 
                onClick={() => { setActiveTab("referrals"); setMobileMenuOpen(false); }}
                className={`text-left py-2 px-3 rounded-lg text-base font-medium ${activeTab === "referrals" ? "bg-slate-900 text-indigo-400" : "text-slate-400"}`}
              >
                Ganhe Créditos
              </button>
            )}
            
            {(currentUser?.email === "wesleybizerra@hotmail.com" || currentUser?.email === "wesleybizerra1@gmail.com") && (
              <button 
                onClick={() => { setActiveTab("admin"); fetchAdminUsers(); setMobileMenuOpen(false); }}
                className={`text-left py-2 px-3 rounded-lg text-base font-medium text-red-400 flex items-center gap-2 ${activeTab === "admin" ? "bg-red-950/20" : ""}`}
              >
                <ShieldAlert className="w-5 h-5" />
                Painel Admin
              </button>
            )}

            <hr className="border-slate-900 my-2" />

            {currentUser ? (
              <div className="flex flex-col gap-3 px-3">
                <div className="text-sm font-semibold text-slate-300">
                  Logado como: <span className="text-white">{currentUser.username}</span>
                </div>
                <button 
                  onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-medium text-red-400 border border-red-950/40 hover:bg-red-950/20 transition-all flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da Conta
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 px-3">
                <button 
                  onClick={() => { setAuthMode("login"); setShowAuthModal(true); setMobileMenuOpen(false); }}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-900 transition-all"
                >
                  Fazer Login
                </button>
                <button 
                  onClick={() => { setAuthMode("register"); setShowAuthModal(true); setMobileMenuOpen(false); }}
                  className="w-full text-center py-2.5 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/10"
                >
                  Criar Conta Gratuita
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-md w-full"
          >
            <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-2xl backdrop-blur-xl ${
              notification.type === "success" 
                ? "bg-emerald-950/90 border-emerald-800/80 text-emerald-100" 
                : "bg-red-950/90 border-red-900/80 text-red-200"
            }`}>
              <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${notification.type === "success" ? "text-emerald-400" : "text-red-400"}`} />
              <div className="flex-1">
                <p className="text-sm leading-relaxed">{notification.text}</p>
              </div>
              <button 
                onClick={() => setNotification(null)}
                className="text-slate-400 hover:text-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Authentication Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAuthModal(false)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
            >
              {/* Header Gradient */}
              <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-display font-extrabold text-2xl text-white">
                    {authMode === "register" ? "Criar sua Conta" : "Entrar no Sistema"}
                  </h3>
                  <button 
                    onClick={() => setShowAuthModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/50 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {authMode === "register" && (
                  <div className="mb-6 p-3.5 bg-indigo-950/40 border border-indigo-900/60 rounded-xl flex gap-3">
                    <Coins className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-200 leading-relaxed">
                      <strong>Bônus de Boas-vindas!</strong> Cadastre-se gratuitamente agora mesmo e ganhe <strong>300 créditos</strong> imediatos para usar em qualquer ferramenta!
                    </p>
                  </div>
                )}

                {authError && (
                  <div className="mb-4 p-3 bg-red-950/50 border border-red-900/50 rounded-xl text-xs text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-4">
                  {authMode === "register" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                        Nome de Usuário
                      </label>
                      <input 
                        type="text" 
                        required
                        value={authForm.username}
                        onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                        placeholder="Seu usuário"
                        className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                      {authMode === "register" ? "Endereço de Email" : "Usuário ou Email"}
                    </label>
                    <input 
                      type={authMode === "register" ? "email" : "text"}
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      placeholder={authMode === "register" ? "exemplo@email.com" : "Digite seu usuário ou email"}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Senha Secreta
                      </label>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {authForm.password.length}/20 caracteres
                      </span>
                    </div>
                    <input 
                      type="password" 
                      required
                      maxLength={20}
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      placeholder="Até 20 caracteres (letras, num, especiais)"
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                      Sua senha pode conter até 20 caracteres, incluindo qualquer caractere especial (Ex: @, #, $, etc.).
                    </p>
                  </div>

                  {authMode === "register" && referredBy && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-900/45 rounded-xl flex items-center gap-2 text-xs text-emerald-300">
                      <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 animate-pulse" />
                      <span>Indicado por <strong>{referredBy}</strong>! Ele ganhará +20 créditos automaticamente.</span>
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={authLoading}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-sm mt-2 transition-all shadow-lg shadow-indigo-600/15"
                  >
                    {authLoading ? "Processando..." : authMode === "register" ? "Criar Minha Conta + 300 Créditos" : "Entrar na Plataforma"}
                  </button>
                </form>

                <div className="mt-6 text-center">
                  <p className="text-xs text-slate-400">
                    {authMode === "register" ? "Já possui uma conta ativa?" : "Ainda não tem conta cadastrada?"}{" "}
                    <button 
                      onClick={() => { setAuthMode(authMode === "register" ? "login" : "register"); setAuthError(null); }}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold underline transition-colors"
                    >
                      {authMode === "register" ? "Fazer Login" : "Ganhar 300 Créditos Grátis"}
                    </button>
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Sections */}
      <main className="flex-1">

        {/* 1. LANDING PAGE */}
        {activeTab === "landing" && (
          <div className="relative overflow-hidden pb-12">
            
            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -z-10" />
            <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-purple-600/800 bg-purple-600/5 rounded-full blur-[140px] -z-10" />

            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-20 text-center relative">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-950/50 border border-indigo-900/60 mb-6">
                <span className="flex h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
                <span className="text-xs font-semibold tracking-wide text-indigo-300 uppercase">
                  Bônus de Boas-Vindas Ativo
                </span>
              </div>

              <h1 className="font-display font-black text-4xl sm:text-6xl tracking-tight text-white max-w-4xl mx-auto leading-[1.1] mb-6">
                Eleve o seu jogo digital com a{" "}
                <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  WB inteligência
                </span>
              </h1>

              <p className="text-slate-400 text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed mb-10">
                Uma suíte completa de ferramentas inteligentes projetada para maximizar sua produtividade, otimizar SEO, criar thumbnails magnéticas e acelerar seus resultados.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                {token ? (
                  <button 
                    onClick={() => setActiveTab("workspace")}
                    className="group flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-7 py-3.5 rounded-xl text-base transition-all shadow-xl shadow-indigo-600/20"
                  >
                    Acessar Meu Painel
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={() => { setAuthMode("register"); setShowAuthModal(true); }}
                      className="group flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-7 py-3.5 rounded-xl text-base transition-all shadow-xl shadow-indigo-600/20 w-full sm:w-auto justify-center"
                    >
                      Começar Agora + 300 Créditos Grátis
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button 
                      onClick={() => { setAuthMode("login"); setShowAuthModal(true); }}
                      className="text-slate-300 hover:text-white font-semibold px-6 py-3.5 rounded-xl border border-slate-800 hover:bg-slate-900 transition-all w-full sm:w-auto text-center"
                    >
                      Já tenho conta
                    </button>
                  </>
                )}
              </div>

              {/* Statistics Showcase */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto mt-20 p-6 rounded-2xl bg-slate-900/40 border border-slate-900 backdrop-blur-md">
                <div className="text-center p-3">
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">14</p>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Ferramentas Pro</p>
                </div>
                <div className="text-center p-3 border-l border-slate-900">
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-indigo-400">300</p>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Créditos de Boas-vindas</p>
                </div>
                <div className="text-center p-3 border-l border-slate-900">
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-purple-400">100%</p>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Processado em Nuvem</p>
                </div>
                <div className="text-center p-3 border-l border-slate-900">
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-pink-400">WhatsApp</p>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Suporte VIP e Créditos</p>
                </div>
              </div>
            </section>

            {/* Tools Grid Explorer */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-900">
              <div className="text-center max-w-3xl mx-auto mb-16">
                <h2 className="font-display font-black text-3xl sm:text-4xl text-white mb-4">
                  Explore Nosso Poderoso Ecossistema
                </h2>
                <p className="text-slate-400 text-base leading-relaxed">
                  Confira as ferramentas disponíveis para alavancar seu projeto. Cada geração consome entre 30 e 50 créditos dependendo do processamento computacional da ferramenta.
                </p>

                {/* Category Filtering Tab Buttons */}
                <div className="flex flex-wrap justify-center gap-2 mt-8">
                  {[
                    { id: "all", label: "Todas" },
                    { id: "social", label: "Mídias Sociais" },
                    { id: "generators", label: "Geradores Úteis" },
                    { id: "utility", label: "Utilitários & Cálculo" }
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id as any)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all border ${
                        categoryFilter === cat.id 
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10" 
                          : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-900"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid Layout */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTools.map((tool) => (
                  <motion.div 
                    layout
                    key={tool.id}
                    className="group bg-slate-900/40 hover:bg-slate-900/80 border border-slate-900/80 hover:border-indigo-500/30 rounded-2xl p-6 transition-all hover:-translate-y-1 shadow-md hover:shadow-2xl flex flex-col justify-between"
                  >
                    <div>
                      {/* Icon & Category & cost badge */}
                      <div className="flex items-center justify-between mb-5">
                        <div className="w-11 h-11 rounded-xl bg-slate-950 flex items-center justify-center border border-slate-800 text-indigo-400 group-hover:text-indigo-300 group-hover:border-indigo-500/30 transition-all shadow-inner">
                          <ToolIcon name={tool.iconName} className="w-5.5 h-5.5" />
                        </div>
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/30 border border-amber-900/30 text-[10px] font-bold text-amber-300">
                          <Coins className="w-3 h-3" />
                          <span>{tool.cost} créditos</span>
                        </div>
                      </div>

                      <h3 className="font-display font-bold text-lg text-white mb-2 group-hover:text-indigo-200 transition-colors">
                        {tool.name}
                      </h3>
                      <p className="text-slate-400 text-xs leading-relaxed mb-4">
                        {tool.description}
                      </p>
                    </div>

                    <button 
                      onClick={() => {
                        if (!token) {
                          setAuthMode("register");
                          setShowAuthModal(true);
                        } else {
                          setSelectedTool(tool);
                          setToolInputs({});
                          setToolResult(null);
                          setActiveTab("workspace");
                        }
                      }}
                      className="w-full mt-2 py-2 px-3 rounded-lg bg-slate-950 hover:bg-indigo-600 border border-slate-800 hover:border-indigo-500 text-xs font-semibold text-slate-300 hover:text-white transition-all flex items-center justify-center gap-1.5"
                    >
                      Acessar Ferramenta
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Visual Call To Convince (Social Proof & Benefits) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-900 bg-slate-950">
              <div className="max-w-3xl mx-auto text-center">
                <h2 className="font-display font-black text-3xl sm:text-4xl text-white mb-6 leading-tight">
                  Por que usar as ferramentas da WB Inteligência?
                </h2>
                <p className="text-slate-400 text-base leading-relaxed mb-10">
                  Nossa plataforma foi planejada nos mínimos detalhes para acelerar o seu crescimento digital, fornecendo insights precisos e otimização por Inteligência Artificial de ponta.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-850">
                    <div className="w-10 h-10 rounded-lg bg-indigo-950 border border-indigo-900 flex items-center justify-center text-indigo-400 mb-4">
                      <Coins className="w-5 h-5" />
                    </div>
                    <h4 className="font-semibold text-white text-base">Crédito Justo por Uso</h4>
                    <p className="text-sm text-slate-400 leading-relaxed mt-2">
                      Sem mensalidades absurdas. Pague apenas pelo que utilizar. Escolha suas ferramentas de acordo com a sua demanda real.
                    </p>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-850">
                    <div className="w-10 h-10 rounded-lg bg-purple-950 border border-purple-900 flex items-center justify-center text-purple-400 mb-4">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <h4 className="font-semibold text-white text-base">Inteligência de Ponta</h4>
                    <p className="text-sm text-slate-400 leading-relaxed mt-2">
                      Nossos sistemas são integrados diretamente ao modelo de última geração da IA do Google (Gemini), garantindo resultados de copywriting excelentes.
                    </p>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-850">
                    <div className="w-10 h-10 rounded-lg bg-pink-950 border border-pink-900 flex items-center justify-center text-pink-400 mb-4">
                      <Share2 className="w-5 h-5" />
                    </div>
                    <h4 className="font-semibold text-white text-base">Indicação Premiada</h4>
                    <p className="text-sm text-slate-400 leading-relaxed mt-2">
                      Ganhe créditos adicionais ao convidar parceiros! Cada amigo que se cadastrar através do seu link gera créditos automáticos para você.
                    </p>
                  </div>
                </div>
              </div>
            </section>

          </div>
        )}

        {/* 2. WORKSPACE AREA */}
        {activeTab === "workspace" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Sidebar: Tools index & Quick Filters */}
              <div className="lg:col-span-4 bg-slate-900/30 border border-slate-900 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-900">
                  <h3 className="font-display font-extrabold text-base text-white flex items-center gap-2">
                    <Cpu className="w-4.5 h-4.5 text-indigo-400" />
                    Painel de Controle
                  </h3>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                    {toolsData.length} ferramentas
                  </span>
                </div>

                {/* Search / Filter Quick Category buttons */}
                <div className="grid grid-cols-3 gap-1 mb-4">
                  {[
                    { id: "all", label: "Todas" },
                    { id: "social", label: "Mídia" },
                    { id: "utility", label: "Uteis" }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id as any)}
                      className={`py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                        categoryFilter === cat.id 
                          ? "bg-indigo-600 border-indigo-500 text-white shadow" 
                          : "bg-slate-950/60 border-slate-900 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* List of tools in Sidebar scrollbox */}
                <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
                  {toolsData
                    .filter(tool => categoryFilter === "all" || tool.category === categoryFilter)
                    .map((tool) => {
                      const isSelected = selectedTool?.id === tool.id;
                      return (
                        <button
                          key={tool.id}
                          onClick={() => {
                            setSelectedTool(tool);
                            setToolInputs({});
                            setToolResult(null);
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-xl transition-all border text-left ${
                            isSelected 
                              ? "bg-indigo-600/10 border-indigo-500/50 text-indigo-200" 
                              : "bg-slate-950/40 border-slate-900/50 text-slate-400 hover:text-slate-200 hover:bg-slate-900/40 hover:border-slate-800"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${
                              isSelected ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-900 border-slate-800 text-slate-400"
                            }`}>
                              <ToolIcon name={tool.iconName} className="w-4.5 h-4.5" />
                            </div>
                            <span className="text-xs font-bold truncate">
                              {tool.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-400/90 pl-2 flex-shrink-0">
                            <Coins className="w-3 h-3" />
                            <span>{tool.cost}</span>
                          </div>
                        </button>
                      );
                    })}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-900 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Créditos Atuais:</span>
                    <span className="font-extrabold text-white flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      {currentUser?.credits?.toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <button 
                    onClick={() => setActiveTab("store")}
                    className="w-full py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1 shadow-md shadow-indigo-600/10"
                  >
                    <Coins className="w-3.5 h-3.5 text-amber-300" />
                    Adquirir Mais Créditos
                  </button>
                </div>
              </div>

              {/* Main Workspace Area */}
              <div className="lg:col-span-8">
                {selectedTool ? (
                  <div className="space-y-6">
                    
                    {/* Tool Detail Card */}
                    <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
                      {/* Decorative colored bar */}
                      <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600" />
                      
                      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
                            <ToolIcon name={selectedTool.iconName} className="w-6 h-6" />
                          </div>
                          <div>
                            <h2 className="font-display font-extrabold text-xl text-white">
                              {selectedTool.name}
                            </h2>
                            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                              Consome {selectedTool.cost} créditos por geração
                            </p>
                          </div>
                        </div>

                        {/* Back or Reset Option */}
                        <button
                          onClick={() => { setSelectedTool(null); setToolResult(null); }}
                          className="text-xs text-slate-500 hover:text-slate-300 hover:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-900 transition-all"
                        >
                          Fechar ferramenta
                        </button>
                      </div>

                      <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-6">
                        {selectedTool.description}
                      </p>

                      {/* Tool Form Fields */}
                      <form onSubmit={executeTool} className="space-y-4">
                        {selectedTool.fields.map((field) => (
                          <div key={field.name}>
                            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                              {field.label}
                            </label>
                            
                            {field.type === "text" && (
                              <input
                                type="text"
                                required
                                placeholder={field.placeholder}
                                value={toolInputs[field.name] || ""}
                                onChange={(e) => setToolInputs({ ...toolInputs, [field.name]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
                              />
                            )}

                            {field.type === "number" && (
                              <input
                                type="number"
                                required
                                placeholder={field.placeholder}
                                value={toolInputs[field.name] || field.defaultValue || ""}
                                onChange={(e) => setToolInputs({ ...toolInputs, [field.name]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
                              />
                            )}

                            {field.type === "textarea" && (
                              <textarea
                                required
                                rows={5}
                                placeholder={field.placeholder}
                                value={toolInputs[field.name] || ""}
                                onChange={(e) => setToolInputs({ ...toolInputs, [field.name]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 transition-all font-sans"
                              />
                            )}

                            {field.type === "select" && (
                              <select
                                value={toolInputs[field.name] || field.defaultValue || ""}
                                onChange={(e) => setToolInputs({ ...toolInputs, [field.name]: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                              >
                                {field.options?.map(opt => (
                                  <option key={opt.value} value={opt.value} className="bg-slate-950 text-slate-100">
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            )}

                            {field.helpText && (
                              <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                                {field.helpText}
                              </p>
                            )}
                          </div>
                        ))}

                        <button
                          type="submit"
                          disabled={executing}
                          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all mt-6 shadow-lg shadow-indigo-600/10 flex items-center justify-center gap-2"
                        >
                          {executing ? (
                            <>
                              <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                              <span>Processando Inteligência...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4.5 h-4.5" />
                              <span>Executar Ferramenta e Consumir {selectedTool.cost} Créditos</span>
                            </>
                          )}
                        </button>
                      </form>
                    </div>

                    {/* Results Container */}
                    <AnimatePresence>
                      {toolResult && (
                        <motion.div 
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="space-y-6"
                        >
                          
                          {/* Standard AI text result */}
                          {toolResult.text && (
                            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8">
                              <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-900">
                                <h3 className="font-display font-extrabold text-base text-white flex items-center gap-2">
                                  <Sparkles className="w-5 h-5 text-indigo-400" />
                                  Resultado da Geração
                                </h3>
                                <button
                                  onClick={() => copyToClipboard(toolResult.text)}
                                  className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 hover:bg-indigo-950/40 px-3 py-1.5 rounded-lg border border-indigo-900/40 transition-all"
                                >
                                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                                  {copied ? "Copiado!" : "Copiar Resultado"}
                                </button>
                              </div>

                              {toolResult.isFallback && (
                                <div className="mb-4 p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-xl text-xs text-indigo-300">
                                  {toolResult.warning}
                                </div>
                              )}

                              {/* Styled markdown output panel */}
                              <div className="prose prose-invert max-w-none text-slate-300 text-sm whitespace-pre-wrap leading-relaxed font-sans font-normal selection:bg-indigo-600">
                                {toolResult.text}
                              </div>
                            </div>
                          )}

                          {/* Customized widgets for Thumbnail Generator */}
                          {selectedTool.id === "thumbnail" && (
                            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
                              <div className="pb-4 border-b border-slate-900">
                                <h3 className="font-display font-extrabold text-base text-white flex items-center gap-2">
                                  <ImageIcon className="w-5 h-5 text-indigo-400" />
                                  Visualizador & Renderizador de Thumbnail Pro
                                </h3>
                                <p className="text-xs text-slate-400 mt-1">
                                  Abaixo está a sua miniatura renderizada localmente em alta resolução (1280x720). Customize as cores, tamanho da fonte e baixe o arquivo em PNG pronto!
                                </p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                                {/* Thumbnail canvas responsive box */}
                                <div className="md:col-span-8 flex justify-center">
                                  <div className="w-full max-w-xl aspect-[16/9] bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-2xl relative">
                                    <canvas 
                                      ref={canvasRef} 
                                      width={1280} 
                                      height={720} 
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                </div>

                                {/* Customizers form panel */}
                                <div className="md:col-span-4 space-y-4">
                                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                                    Ajustes Rápidos da Imagem
                                  </h4>

                                  <div>
                                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Background Estilo</label>
                                    <select 
                                      value={thumbBgType}
                                      onChange={(e) => setBgPreset(e.target.value as any)}
                                      className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
                                    >
                                      <option value="gradient">Gradients Modernos</option>
                                      <option value="solid">Cores Sólidas Profundas</option>
                                      <option value="pattern">Grid Técnico Futurista</option>
                                    </select>
                                  </div>

                                  {thumbBgType === "gradient" && (
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Paleta de Degradê</label>
                                      <select 
                                        value={thumbBgValue}
                                        onChange={(e) => setThumbBgValue(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
                                      >
                                        <option value="linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)">Vindicta Indigo (Roxo/Azul)</option>
                                        <option value="linear-gradient(135deg, #020617 0%, #0891b2 100%)">Cyber Cyan (Chumbo/Teal)</option>
                                        <option value="linear-gradient(135deg, #c2410c 0%, #dc2626 100%)">Lava Flare (Laranja/Vermelho)</option>
                                      </select>
                                    </div>
                                  )}

                                  {thumbBgType === "solid" && (
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Cor Chumbo</label>
                                      <select 
                                        value={thumbBgValue}
                                        onChange={(e) => setThumbBgValue(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
                                      >
                                        <option value="chumbo">Slate Chumbo Escuro (#0F172A)</option>
                                        <option value="azul">Indigo Escuro Profundo (#1E1B4B)</option>
                                      </select>
                                    </div>
                                  )}

                                  <div>
                                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Texto de Destaque</label>
                                    <input 
                                      type="text" 
                                      value={thumbTitleText}
                                      onChange={(e) => setThumbTitleText(e.target.value)}
                                      className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
                                    />
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Tamanho Fonte</label>
                                      <input 
                                        type="number" 
                                        value={thumbTextSize}
                                        onChange={(e) => setThumbTextSize(parseInt(e.target.value) || 40)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Cor do Texto</label>
                                      <input 
                                        type="color" 
                                        value={thumbTextColor}
                                        onChange={(e) => setThumbTextColor(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded h-8 text-xs cursor-pointer"
                                      />
                                    </div>
                                  </div>

                                  <button
                                    onClick={downloadThumbnail}
                                    className="w-full mt-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 shadow"
                                  >
                                    <Download className="w-4 h-4" />
                                    Baixar Thumbnail (.PNG)
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Customized widgets for CV/Resume Generator (rendering CV preview with print option) */}
                          {selectedTool.id === "cv" && (
                            <div className="bg-white text-slate-900 border border-slate-200 rounded-2xl p-8 shadow-2xl relative max-w-3xl mx-auto print:border-none print:shadow-none print:p-0 font-sans">
                              {/* Top accent bar */}
                              <div className="h-2 bg-slate-900 -mx-8 -mt-8 rounded-t-2xl print:hidden" />
                              
                              <div className="flex justify-between items-start mb-6 border-b pb-6 border-slate-200 print:pb-4">
                                <div>
                                  <h1 className="font-display font-extrabold text-3xl tracking-tight text-slate-900 uppercase">
                                    {toolInputs.name || "Seu Nome Completo"}
                                  </h1>
                                  <p className="text-indigo-600 font-bold tracking-wide uppercase text-sm mt-1">
                                    {toolInputs.profession || "Sua Profissão Alvo"}
                                  </p>
                                </div>
                                <button
                                  onClick={printCV}
                                  className="print:hidden px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md"
                                >
                                  <Printer className="w-4 h-4" />
                                  Imprimir / Salvar PDF
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                                <div className="md:col-span-8 space-y-6">
                                  <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b pb-1 mb-2">Perfil Profissional</h3>
                                    <p className="text-xs text-slate-700 leading-relaxed text-justify">
                                      Profissional extremamente capacitado focado em implementar soluções modernas e estratégias de alta performance no segmento de {toolInputs.profession || "Atuação"}. Com ampla bagagem prática nas competências descritas, facilidade de trabalho sob pressão e focado no crescimento escalonável do ecossistema corporativo.
                                    </p>
                                  </div>

                                  <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b pb-1 mb-2">Histórico de Conquistas Relevantes</h3>
                                    <ul className="list-disc pl-4 space-y-2 text-xs text-slate-700 leading-relaxed">
                                      <li><strong>Redefinição Operacional:</strong> Liderou a implantação de novos fluxos de processos estruturados aumentando o engajamento orgânico em 20%.</li>
                                      <li><strong>Otimização de Custos:</strong> Gerenciou e otimizou orçamentos de tráfego que reduziram custos de conversão em até 15%.</li>
                                      <li><strong>Automação Inteligente:</strong> Desenvolveu e implementou ferramentas inteligentes que pouparam horas de micro-tarefas operacionais da equipe.</li>
                                    </ul>
                                  </div>
                                </div>

                                <div className="md:col-span-4 space-y-6 md:border-l md:pl-6 border-slate-200">
                                  <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b pb-1 mb-2">Competências</h3>
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                      {toolInputs.skills?.split(",").map((sk, idx) => (
                                        <span key={idx} className="bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold px-2 py-1 rounded">
                                          {sk.trim()}
                                        </span>
                                      )) || (
                                        <span className="text-xs text-slate-400">Nenhuma competência inserida</span>
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b pb-1 mb-2">Contato</h3>
                                    <p className="text-[11px] text-slate-600 leading-relaxed">
                                      Fone: (00) 00000-0000<br />
                                      Email: cadastrado@sistema.com.br<br />
                                      Cidade: São Paulo, Brasil
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-8 pt-4 border-t border-slate-100 text-center text-[9px] text-slate-400 print:mt-4">
                                Currículo gerado e estruturado de forma inteligente.
                              </div>
                            </div>
                          )}

                          {/* Specific widget formatting for Password */}
                          {selectedTool.id === "password" && toolResult.password && (
                            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
                              <h3 className="font-display font-bold text-base text-white">
                                Detalhes de Segurança da Senha
                              </h3>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 rounded-lg bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Força da Senha</p>
                                  <p className="text-sm font-bold text-emerald-400 mt-1">{toolResult.strength}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Entropia da Senha</p>
                                  <p className="text-sm font-bold text-white mt-1">{toolResult.entropy} bits</p>
                                </div>
                              </div>
                              <div className="p-4 rounded-xl bg-slate-950 border border-slate-900">
                                <p className="text-xs font-bold text-slate-300 mb-2">Dicas Essenciais:</p>
                                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-400">
                                  {toolResult.tips?.map((t: string, i: number) => (
                                    <li key={i}>{t}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}

                          {/* Specific widget layout for CPM Calculator */}
                          {selectedTool.id === "cpm" && toolResult.calculated && (
                            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
                              <h3 className="font-display font-bold text-base text-white">
                                Detalhamento dos Cálculos de CPM
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">CPM Obtido</p>
                                  <p className="text-base font-extrabold text-indigo-400 mt-1">
                                    R$ {toolResult.calculated.cpm ? toolResult.calculated.cpm.toFixed(2) : "0.00"}
                                  </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Investimento Total</p>
                                  <p className="text-base font-extrabold text-white mt-1">
                                    R$ {toolResult.calculated.cost ? toolResult.calculated.cost.toFixed(2) : "0.00"}
                                  </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Impressões Registradas</p>
                                  <p className="text-base font-extrabold text-white mt-1">
                                    {toolResult.calculated.impressions ? Math.round(toolResult.calculated.impressions).toLocaleString("pt-BR") : "0"}
                                  </p>
                                </div>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed italic bg-slate-950/40 p-3 rounded-lg border border-slate-900">
                                {toolResult.explanation}
                              </p>
                            </div>
                          )}

                          {/* Specific layout for Views Calculator */}
                          {selectedTool.id === "views" && toolResult.requiredViews && (
                            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
                              <h3 className="font-display font-bold text-base text-white">
                                Detalhamento de Visualizações Estimadas
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Visualizações Necessárias</p>
                                  <p className="text-2xl font-black text-indigo-400 mt-1">
                                    {toolResult.requiredViews.toLocaleString("pt-BR")}
                                  </p>
                                  <p className="text-[10px] text-slate-500 mt-1">Aproximado para monetização ativa</p>
                                </div>
                                <div className="p-4 rounded-xl bg-slate-950 border border-slate-900">
                                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Meta de Ganhos</p>
                                  <p className="text-2xl font-black text-white mt-1">
                                    R$ {toolResult.targetEarnings.toFixed(2)}
                                  </p>
                                  <p className="text-[10px] text-slate-500 mt-1">Com base no CPM médio de R$ {toolResult.averageCpm.toFixed(2)}</p>
                                </div>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed italic bg-slate-950/40 p-3 rounded-lg border border-slate-900">
                                {toolResult.explanation}
                              </p>
                            </div>
                          )}

                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>
                ) : (
                  <div className="text-center py-20 bg-slate-900/10 border border-slate-900 border-dashed rounded-2xl">
                    <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <h3 className="font-display font-bold text-lg text-white mb-2">Selecione uma Ferramenta</h3>
                    <p className="text-slate-500 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
                      Escolha uma das 14 ferramentas listadas no painel lateral esquerdo para iniciar a geração de conteúdo estratégico imediatamente.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* 3. CREDITS PURCHASE STORE PAGE (LOJA DE CRÉDITOS) */}
        {activeTab === "store" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative">
            <div className="absolute top-0 left-1/3 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[100px] -z-10" />

            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white mb-4">
                Loja Oficial de Créditos
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed max-w-2xl mx-auto">
                Adquira créditos adicionais para expandir suas gerações na plataforma. O processamento do saldo é feito de forma imediata e transparente.
              </p>
            </div>

            {/* Price Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6 mb-12">
              {[
                { amount: 1000, price: "5.00" },
                { amount: 2000, price: "10.00", badge: "Mais Popular" },
                { amount: 3000, price: "15.00" },
                { amount: 4000, price: "20.00" },
                { amount: 5000, price: "25.00" },
                { amount: 7000, price: "30.00", badge: "Melhor Valor" }
              ].map((pack) => (
                <div 
                  key={pack.amount} 
                  className={`relative bg-slate-900 border rounded-2xl p-6 transition-all hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between ${
                    pack.badge 
                      ? "border-indigo-500/50 ring-1 ring-indigo-500/10" 
                      : "border-slate-800"
                  }`}
                >
                  {pack.badge && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-indigo-600 text-[9px] font-black uppercase text-white tracking-wider">
                      {pack.badge}
                    </span>
                  )}

                  <div className="text-center mt-2">
                    {/* Visual credit icon */}
                    <div className="w-12 h-12 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto mb-4 text-amber-400 shadow-inner">
                      <Coins className="w-6 h-6" />
                    </div>

                    <h3 className="font-display font-black text-xl text-white">
                      {pack.amount.toLocaleString("pt-BR")}
                    </h3>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-0.5">Créditos</p>

                    <div className="my-6">
                      <span className="text-xs text-slate-500 font-bold uppercase mr-1">R$</span>
                      <span className="font-display font-black text-3xl text-white">{pack.price}</span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                      Aproximadamente {Math.floor(pack.amount / 35)} a {Math.floor(pack.amount / 50)} gerações completas.
                    </p>
                  </div>

                  {/* WhatsApp redirection link on click */}
                  <a 
                    href="https://chat.whatsapp.com/KY9oQLz3OAXGbi50rji1Zq"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full text-center py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/15 uppercase tracking-wider block"
                  >
                    COMPRAR
                  </a>
                </div>
              ))}
            </div>

            {/* Instruction block on how to get the credits credited */}
            <div className="max-w-3xl mx-auto p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 backdrop-blur flex flex-col md:flex-row gap-6 items-center">
              <div className="w-14 h-14 rounded-full bg-indigo-950/80 border border-indigo-900 flex items-center justify-center text-indigo-400 flex-shrink-0">
                <Coins className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h4 className="font-display font-bold text-lg text-white mb-1">Como Funciona a Recarga?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ao clicar no botão <strong>COMPRAR</strong>, você será redirecionado para o nosso Grupo Oficial do WhatsApp. Realize o pagamento de forma simples via PIX e envie o comprovante juntamente com o seu <strong>nome de usuário</strong> cadastrado no site para o administrador. Ele irá creditar seu saldo instantaneamente!
                </p>
              </div>
            </div>

          </div>
        )}

        {/* 5. REFERRALS PAGE (GANHE CRÉDITOS) */}
        {activeTab === "referrals" && currentUser && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative">
            <div className="absolute top-0 right-1/4 w-[300px] h-[300px] bg-indigo-600/10 rounded-full blur-[80px] -z-10" />
            <div className="absolute bottom-0 left-1/4 w-[300px] h-[300px] bg-emerald-600/5 rounded-full blur-[100px] -z-10" />

            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-900 text-emerald-400 text-xs font-black uppercase tracking-wider">
                🎁 Programa de Afiliados Oficial
              </span>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white mt-4 mb-3">
                Ganhe Créditos Indicando Amigos!
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed max-w-2xl mx-auto">
                Ajude-nos a expandir a plataforma compartilhando o seu link exclusivo. Para cada amigo que se cadastrar através do seu link, você ganha créditos automáticos.
              </p>
            </div>

            {/* Main Referral Board */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch mb-12">
              
              {/* Left Column: Explainer and Steps */}
              <div className="md:col-span-7 bg-slate-900/40 border border-slate-900 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h3 className="font-display font-bold text-lg text-white mb-6 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    Como funciona o ganho?
                  </h3>

                  <div className="space-y-6">
                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-indigo-950 border border-indigo-900/60 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                        1
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-sm">Copie seu link exclusivo</h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Seu link curto e personalizado já está ativo e pronto para ser compartilhado.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-indigo-950 border border-indigo-900/60 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                        2
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-sm">Seus amigos se cadastram</h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Ao acessar o seu link, eles são direcionados ao portal, ganham <strong>300 créditos gratuitos de boas-vindas</strong> e concluem o cadastro.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-900/60 flex items-center justify-center text-xs font-bold text-emerald-400 flex-shrink-0">
                        3
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-sm">Você ganha na hora!</h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Assim que o cadastro for efetuado, você recebe automaticamente <strong>+20 créditos</strong> em sua conta para usar em qualquer ferramenta!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-900 flex items-center gap-3 text-xs text-slate-400">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Seu código de indicação <strong className="text-emerald-400">{currentUser.username}</strong> está ativo.</span>
                </div>
              </div>

              {/* Right Column: Promotional Code & Sharing buttons */}
              <div className="md:col-span-5 bg-gradient-to-br from-slate-900 to-indigo-950/20 border border-slate-850 rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl" />
                
                <div>
                  <h3 className="font-display font-bold text-base text-white mb-4">
                    Seu Link de Convite
                  </h3>

                  {/* Direct Link copy box */}
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl font-mono text-xs text-indigo-300 flex items-center justify-between gap-2 mb-6">
                    <span className="truncate select-all">{window.location.origin}/{currentUser.username}</span>
                    <button 
                      onClick={() => {
                        copyToClipboard(`${window.location.origin}/${currentUser.username}`);
                      }}
                      className="p-1.5 hover:bg-slate-900 rounded-lg text-indigo-400 hover:text-indigo-200 transition-colors"
                      title="Copiar Link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="font-display font-bold text-base text-white mb-3">
                    Mensagem de Divulgação
                  </h3>
                  
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-900 font-mono text-[10px] text-slate-400 leading-relaxed mb-6 select-all max-h-32 overflow-y-auto">
                    WB Inteligência - O portal definitivo de ferramentas com IA! Gerador de nomes, bios, de redes sociais, títulos para YouTube, calculadora de CPM, prompts e muito mais. Cadastre-se e ganhe 300 créditos gratuitos de boas-vindas!
                    <br /><br />
                    👉 Acesse agora pelo meu link exclusivo: {window.location.origin}/{currentUser.username}
                  </div>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={handleShare}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-lg shadow-indigo-600/10"
                  >
                    <Share2 className="w-4 h-4" />
                    Copiar Mensagem Formatada
                  </button>
                  
                  <a 
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `WB Inteligência - O portal definitivo de ferramentas com IA! Gerador de nomes, bios, de redes sociais, títulos para YouTube, calculadora de CPM, prompts e muito mais. Cadastre-se e ganhe 300 créditos gratuitos de boas-vindas!\n\n👉 Acesse agora pelo meu link exclusivo: ${window.location.origin}/${currentUser.username}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-lg shadow-emerald-600/10"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Enviar no WhatsApp
                  </a>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* 4. ADMIN PANEL (PÁGINA DE ADMIN) */}
        {activeTab === "admin" && (currentUser?.email === "wesleybizerra@hotmail.com" || currentUser?.email === "wesleybizerra1@gmail.com") && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            
            {/* Admin Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-900 mb-8">
              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
                  <ShieldAlert className="w-7 h-7 text-red-500" />
                  Painel Administrativo WB
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Gerenciamento global de credenciais de usuários e distribuição de pacotes de crédito.
                </p>
              </div>

              {/* Quick actions or reload */}
              <button
                onClick={fetchAdminUsers}
                disabled={adminLoading}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold rounded-lg text-slate-300 transition-all"
              >
                {adminLoading ? "Atualizando..." : "Atualizar Lista de Usuários"}
              </button>
            </div>

            {/* Search filter for user table */}
            <div className="mb-6">
              <input 
                type="text"
                placeholder="Filtrar por nome de usuário ou email..."
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* User List Table */}
            {adminLoading ? (
              <div className="text-center py-20 bg-slate-900/20 border border-slate-900 rounded-2xl">
                <RefreshCw className="w-10 h-10 animate-spin text-indigo-500 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">Carregando banco de dados de usuários...</p>
              </div>
            ) : (
              <div className="bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-900 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="p-4">Usuário</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Créditos</th>
                        <th className="p-4">Criado Em</th>
                        <th className="p-4 text-right">Adicionar Créditos (Ações Rápidas)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900 text-xs text-slate-300">
                      {adminUsers
                        .filter(u => 
                          u.username.toLowerCase().includes(adminSearch.toLowerCase()) || 
                          u.email.toLowerCase().includes(adminSearch.toLowerCase())
                        )
                        .map((user) => (
                          <tr key={user.id} className="hover:bg-slate-900/30 transition-all">
                            <td className="p-4 font-bold text-white">{user.username}</td>
                            <td className="p-4 text-slate-400 font-mono">{user.email}</td>
                            <td className="p-4">
                              <span className="font-extrabold text-amber-400 flex items-center gap-1">
                                <Coins className="w-3.5 h-3.5" />
                                {user.credits.toLocaleString("pt-BR")}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500 font-mono">
                              {new Date(user.createdAt).toLocaleDateString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center justify-end gap-1.5">
                                {[
                                  { amount: 1000, label: "+1K" },
                                  { amount: 2000, label: "+2K" },
                                  { amount: 3000, label: "+3K" },
                                  { amount: 4000, label: "+4K" },
                                  { amount: 5000, label: "+5K" },
                                  { amount: 7000, label: "+7K" }
                                ].map(btn => (
                                  <button
                                    key={btn.amount}
                                    onClick={() => handleAddCreditsAdmin(user.id, btn.amount)}
                                    className="px-2.5 py-1 bg-slate-950 hover:bg-indigo-600 border border-slate-800 hover:border-indigo-500 rounded text-[10px] font-black text-slate-300 hover:text-white transition-all shadow-sm"
                                  >
                                    {btn.label}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}

                      {adminUsers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="text-center p-8 text-slate-500 font-medium">
                            Nenhum usuário cadastrado no sistema.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* Modern Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-sm text-white tracking-wider uppercase bg-slate-900 border border-slate-800 px-3 py-1 rounded">
              WB inteligência
            </span>
          </div>
          <p className="text-xs text-slate-600 font-medium">
            &copy; 2026 WB inteligência. Todos os direitos reservados. Portal de Ferramentas Estratégicas Premium com Inteligência Artificial.
          </p>
          <div className="flex items-center gap-4 text-xs">
            <a 
              href="https://chat.whatsapp.com/KY9oQLz3OAXGbi50rji1Zq" 
              target="_blank" 
              rel="noreferrer"
              className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
            >
              Comunidade VIP
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>

    </div>
  );

  // Helper setter to handle canvas updates properly
  function setBgPreset(preset: "gradient" | "solid" | "pattern") {
    setThumbBgType(preset);
    if (preset === "gradient") {
      setThumbBgValue("linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)");
    } else if (preset === "solid") {
      setThumbBgValue("chumbo");
    } else {
      setThumbBgValue("pattern");
    }
  }
}
