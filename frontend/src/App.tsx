import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Link,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Box,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  CreditCard,
  FileText,
  Heart,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Truck,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  addCartItem,
  checkout as checkoutApi,
  getAdminDashboard,
  getAdminUsers,
  getAdminVendors,
  getCart,
  getCurrentUser,
  getCustomerDashboard,
  getOperationsDashboard,
  getOrders,
  getProducts,
  getVendorDashboard,
  getVendorOrders,
  getVendors,
  login as loginApi,
  logout as logoutApi,
  register as registerApi,
  removeCartItem,
  setVendorActive,
  updateCartItem,
} from "./api";
import {
  categories,
  products as demoProducts,
  vendors as demoVendors,
} from "./data";
import type { CartItem, Product, User, Vendor } from "./types";
import {
  OrderFulfillmentPanel,
  QuotationsPanel,
  VendorProductsPanel,
} from "./components/VendorWorkspace";
import { detectDeliveryAddress } from "./utils/location";

type UiRole = "customer" | "vendor" | "admin" | "operations";

interface AuthValue {
  user: User | null;
  role: UiRole;
  signIn: (user: User) => void;
  signOut: () => Promise<void>;
}

interface CartValue {
  items: CartItem[];
  add: (product: Product, quantity?: number) => void;
  quantity: (id: string, delta: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}

interface CatalogValue {
  products: Product[];
  vendors: Vendor[];
  loading: boolean;
  offline: boolean;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
const CartContext = createContext<CartValue | null>(null);
const CatalogContext = createContext<CatalogValue>({
  products: demoProducts,
  vendors: demoVendors,
  loading: false,
  offline: true,
  refresh: async () => {},
});
const dashboardDateLabel = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

function normalizeRole(rawRole: unknown): UiRole {
  const value = String(rawRole || "CUSTOMER").toUpperCase();
  if (value === "VENDOR") return "vendor";
  if (value === "SUPER_ADMIN" || value === "ADMIN") return "admin";
  if (value === "OPERATIONS_MANAGER" || value === "OPERATIONS")
    return "operations";
  return "customer";
}

function dashboardPathForRole(role: UiRole): string {
  if (role === "vendor") return "/vendor/dashboard";
  if (role === "admin") return "/admin/dashboard";
  if (role === "operations") return "/operations";
  return "/dashboard";
}

function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
function useCatalog() {
  return useContext(CatalogContext);
}

function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      return JSON.parse(
        localStorage.getItem("gn-user") || "null",
      ) as User | null;
    } catch {
      return null;
    }
  });
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("gn-cart") || "[]") as CartItem[];
    } catch {
      return [];
    }
  });
  const [catalog, setCatalog] = useState<CatalogValue>({
    products: demoProducts,
    vendors: demoVendors,
    loading: true,
    offline: false,
    refresh: async () => {},
  });

  async function loadCatalog(target?: (v: CatalogValue) => void) {
    const [pRes, vRes] = await Promise.allSettled([
      getProducts(),
      getVendors(),
    ]);
    const catalogProducts =
      pRes.status === "fulfilled" && pRes.value.length
        ? pRes.value
        : demoProducts;
    const catalogVendors =
      vRes.status === "fulfilled" && vRes.value.length
        ? vRes.value
        : demoVendors;
    const isOffline = pRes.status === "rejected" || vRes.status === "rejected";
    const next: CatalogValue = {
      products: catalogProducts,
      vendors: catalogVendors,
      loading: false,
      offline: isOffline,
      refresh: () => loadCatalog(setCatalog),
    };
    if (target) target(next);
    else setCatalog(next);
  }

  useEffect(() => {
    let active = true;
    void loadCatalog((next) => {
      if (active) setCatalog(next);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("gonirman_token");
    if (!token) return;
    let active = true;
    getCurrentUser()
      .then((current) => {
        if (!active) return;
        setUser(current);
        if (normalizeRole(current.role) === "customer") {
          getCart()
            .then((backendCart) => {
              if (!active || !Array.isArray(backendCart)) return;
              const mapped: CartItem[] = backendCart
                .filter((row: any) => row?.product)
                .map((row: any) => ({
                  product: {
                    id: String(row.product.id),
                    name: row.product.name || "",
                    category: row.product.category?.name || "",
                    vendorId: String(row.product.vendor?.id || ""),
                    vendor: row.product.vendor?.businessName || "",
                    image: row.product.image || "",
                    unit: row.product.unit || "",
                    description: row.product.description || "",
                    equivalentKey: row.product.equivalentKey || "",
                    price: Number(row.product.price || 0),
                    stock: Number(row.product.stock || 0),
                    rating: 0,
                    reviews: 0,
                    specs: [],
                  },
                  quantity: Number(row.quantity || 1),
                }));
              if (mapped.length) setItems(mapped);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        localStorage.removeItem("gonirman_token");
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("gn-cart", JSON.stringify(items));
  }, [items]);
  useEffect(() => {
    if (user) localStorage.setItem("gn-user", JSON.stringify(user));
    else localStorage.removeItem("gn-user");
  }, [user]);

  const role = normalizeRole(user?.role);

  const cartValue = useMemo<CartValue>(
    () => ({
      items,
      add: (product, quantity = 1) => {
        setItems((current) => {
          const existing = current.find(
            (item) => item.product.id === product.id,
          );
          return existing
            ? current.map((item) =>
                item.product.id === product.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item,
              )
            : [...current, { product, quantity }];
        });
        if (localStorage.getItem("gonirman_token") && role === "customer") {
          addCartItem(product.id, quantity).catch(() => {});
        }
      },
      quantity: (id, delta) => {
        let nextQty = 1;
        setItems((current) =>
          current.map((item) => {
            if (item.product.id !== id) return item;
            nextQty = Math.max(1, item.quantity + delta);
            return { ...item, quantity: nextQty };
          }),
        );
        if (localStorage.getItem("gonirman_token") && role === "customer") {
          updateCartItem(id, nextQty).catch(() => {});
        }
      },
      remove: (id) => {
        setItems((current) => current.filter((item) => item.product.id !== id));
        if (localStorage.getItem("gonirman_token") && role === "customer") {
          removeCartItem(id).catch(() => {});
        }
      },
      clear: () => setItems([]),
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
      ),
    }),
    [items, role],
  );

  async function signOut() {
    try {
      await logoutApi();
    } catch {
      localStorage.removeItem("gonirman_token");
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, role, signIn: setUser, signOut }}>
      <CartContext.Provider value={cartValue}>
        <CatalogContext.Provider value={catalog}>
          {children}
        </CatalogContext.Provider>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
}

function App() {
  return (
    <Providers>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="marketplace" element={<MarketplacePage />} />
          <Route path="category/:slug" element={<MarketplacePage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="products/:id" element={<ProductPage />} />
          <Route path="vendors" element={<VendorsPage />} />
          <Route path="vendor/:id" element={<VendorPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="auth" element={<AuthPage />} />
          <Route
            path="dashboard/*"
            element={<DashboardPage role="customer" />}
          />
          <Route
            path="customer/dashboard/*"
            element={<DashboardPage role="customer" />}
          />
          <Route
            path="vendor/dashboard/*"
            element={<DashboardPage role="vendor" />}
          />
          <Route path="admin/*" element={<DashboardPage role="admin" />} />
          <Route
            path="admin/dashboard/*"
            element={<DashboardPage role="admin" />}
          />
          <Route
            path="operations/*"
            element={<DashboardPage role="operations" />}
          />
          <Route
            path="operations/dashboard/*"
            element={<DashboardPage role="operations" />}
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Providers>
  );
}

function SiteLayout() {
  const { count } = useCart();
  const { user, role, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate(`/marketplace?q=${encodeURIComponent(search)}`);
  }
  return (
    <div className="app-shell">
      <div className="announcement">
        <span>
          <Sparkles size={13} /> Built for people who build
        </span>
        <span className="announcement-right">
          Quality materials, delivered to your site <ArrowRight size={13} />
        </span>
      </div>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="Go Nirman home">
          <span className="brand-mark">
            <span />
          </span>
          <span>
            go<span className="brand-light">nirman</span>
            <small>BUILD BETTER. TOGETHER.</small>
          </span>
        </Link>
        <nav
          className={`main-nav ${menuOpen ? "mobile-open" : ""}`}
          onClick={() => setMenuOpen(false)}
        >
          <NavLink to="/marketplace">Materials</NavLink>
          <NavLink to="/vendors">Vendors</NavLink>
          <a href="/#how-it-works">How it works</a>
          <div className="nav-dropdown">
            <button
              type="button"
              className="nav-link"
              onClick={() => navigate("/marketplace")}
            >
              Explore <ChevronDown size={14} />
            </button>
          </div>
        </nav>
        <div className="header-actions">
          <form className="header-search" onSubmit={submitSearch}>
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search materials..."
              aria-label="Search materials"
            />
          </form>
          <Link
            className="icon-action compare-action"
            to="/compare"
            aria-label="Compare products"
          >
            <SlidersHorizontal size={19} />
            <span className="tiny-label">Compare</span>
          </Link>
          <Link
            className="icon-action cart-action"
            to="/cart"
            aria-label={`Cart, ${count} items`}
          >
            <ShoppingBag size={20} />
            <span className="tiny-label">Cart</span>
            {count > 0 && <span className="count-badge">{count}</span>}
          </Link>
          {user ? (
            <div className="account-wrap">
              <Link to={dashboardPathForRole(role)} className="account-button">
                <span className="avatar">{user.name[0]?.toUpperCase()}</span>
                <span className="tiny-label">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                className="signout-button"
                onClick={() => {
                  void signOut();
                }}
                title="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <Link to="/auth" className="login-link">
              Sign in <ArrowUpRight size={14} />
            </Link>
          )}
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <Footer />
      <ToastHost />
    </div>
  );
}

let toastCallback: ((message: string) => void) | null = null;
function notify(message: string) {
  toastCallback?.(message);
}
function ToastHost() {
  const [toast, setToast] = useState("");
  useEffect(() => {
    toastCallback = (message) => {
      setToast(message);
      window.setTimeout(() => setToast(""), 2600);
    };
    return () => {
      toastCallback = null;
    };
  }, []);
  return toast ? (
    <div className="toast">
      <Check size={17} />
      {toast}
    </div>
  ) : null;
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <span />
            </span>
            <span>
              go<span className="brand-light">nirman</span>
              <small>BUILD BETTER. TOGETHER.</small>
            </span>
          </Link>
          <p>
            Better materials. Trusted people.
            <br />A stronger foundation for every idea.
          </p>
        </div>
        <div className="footer-col">
          <b>Discover</b>
          <Link to="/marketplace">Shop materials</Link>
          <Link to="/vendors">Find a vendor</Link>
          <Link to="/category/cement">Cement</Link>
          <Link to="/category/steel">Steel</Link>
        </div>
        <div className="footer-col">
          <b>Go Nirman</b>
          <Link to="/#how-it-works">How it works</Link>
          <Link to="/dashboard">Your orders</Link>
          <Link to="/auth">Become a partner</Link>
          <Link to="/auth">Get in touch</Link>
        </div>
        <div className="footer-note">
          <span className="footer-sun">
            <Leaf size={19} />
          </span>
          <p>
            Building a better way
            <br />
            to build in India.
          </p>
          <span>Made with purpose in Bengaluru, India</span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 Go Nirman Technologies. All rights reserved.</span>
        <span>
          <Link to="/auth">Privacy</Link>
          <Link to="/auth">Terms</Link>
          <span>India · English (INR ₹)</span>
        </span>
      </div>
    </footer>
  );
}

function SectionTitle({
  eyebrow,
  title,
  copy,
  link,
  to = "/marketplace",
}: {
  eyebrow?: string;
  title: string;
  copy?: string;
  link?: string;
  to?: string;
}) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
      </div>
      {link && (
        <Link className="text-link" to={to}>
          {link} <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

function getCategoryName(category: unknown): string {
  if (typeof category === "string") return category;
  if (category && typeof category === "object") {
    const cat = category as Record<string, unknown>;
    return String(cat.name ?? cat.categoryName ?? "Uncategorized");
  }
  return "Uncategorized";
}

function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const { add } = useCart();
  const [saved, setSaved] = useState(false);
  const [compared, setCompared] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("gn-compare") || "[]") as string[]
      ).includes(product.id);
    } catch {
      return false;
    }
  });
  function toggleCompare() {
    const stored = JSON.parse(
      localStorage.getItem("gn-compare") || "[]",
    ) as string[];
    const next = stored.includes(product.id)
      ? stored.filter((id) => id !== product.id)
      : [...stored, product.id].slice(-4);
    localStorage.setItem("gn-compare", JSON.stringify(next));
    setCompared(next.includes(product.id));
    notify(
      next.includes(product.id)
        ? "Added to your comparison"
        : "Removed from comparison",
    );
  }
  return (
    <motion.article
      className="product-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.045, duration: 0.3 }}
    >
      <div className="product-visual">
        <Link to={`/product/${product.id}`}>
          <img
            src={product.image}
            alt={product.name}
            className="product-image"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/images/product-placeholder.svg";
            }}
          />
        </Link>
        {product.badge && (
          <span className="product-badge">{product.badge}</span>
        )}
        <div className="product-quick">
          <button
            onClick={() => setSaved((value) => !value)}
            aria-label={saved ? "Remove from saved" : "Save product"}
            className={saved ? "active" : ""}
          >
            <Heart size={16} fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            onClick={toggleCompare}
            aria-label="Compare product"
            className={compared ? "active" : ""}
          >
            <SlidersHorizontal size={15} />
          </button>
        </div>
        <button
          className="quick-add"
          onClick={() => {
            add(product);
            notify(`${product.name} added to cart`);
          }}
          aria-label={`Add ${product.name} to cart`}
        >
          <Plus size={19} />
        </button>
      </div>
      <div className="product-info">
        <Link
          className="product-category"
          to={`/category/${encodeURIComponent(getCategoryName(product.category).toLowerCase())}`}
        >
          {getCategoryName(product.category)}
        </Link>
        <Link className="product-name" to={`/product/${product.id}`}>
          {product.name}
        </Link>
        <div className="product-meta">
          <span className="rating">
            <Star size={13} fill="currentColor" /> {product.rating}{" "}
            <span>({product.reviews})</span>
          </span>
          <span className="product-vendor">
            <Store size={12} /> {product.vendor}
          </span>
        </div>
        <div className="product-price">
          <b>₹{product.price.toLocaleString("en-IN")}</b>
          <span> / {product.unit}</span>
        </div>
      </div>
    </motion.article>
  );
}

function HomePage() {
  const { products, vendors } = useCatalog();
  const featured = products.slice(0, 4);
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span className="kicker-line" /> YOUR PROJECT. YOUR PEOPLE. YOUR
            PLACE.
          </span>
          <h1>
            Build with
            <br />
            <em>better</em> things.
          </h1>
          <p>
            Find quality construction materials from people who care about your
            project as much as you do.
          </p>
          <div className="hero-buttons">
            <Link to="/marketplace" className="button button-dark">
              Explore materials <ArrowRight size={16} />
            </Link>
            <Link to="/vendors" className="button button-outline">
              Meet our vendors <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack">
              <span>R</span>
              <span>M</span>
              <span>A</span>
              <span>+</span>
            </div>
            <div>
              <div className="stars">★★★★★</div>
              <small>Loved by 2,400+ builders</small>
            </div>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-art-frame">
            <img
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=88"
              alt="Beautiful, light-filled home under construction"
            />
            <div className="image-wash" />
          </div>
          <div className="hero-stamp">
            <span>MADE FOR</span>
            <strong>
              the long
              <br />
              haul.
            </strong>
            <span>BUILT ON TRUST · EST. 2024</span>
          </div>
          <div className="hero-note">
            <span className="note-dot" /> A little more human.
            <br />A lot more dependable.
          </div>
          <div className="hero-index">
            01 <span>—</span> 04
          </div>
        </div>
      </section>
      <div className="trust-strip">
        <span>Thoughtful sourcing.</span>
        <span>Verified local vendors.</span>
        <span>Prices you can trust.</span>
        <span>Delivery that shows up.</span>
      </div>
      <section className="home-categories content-section">
        <SectionTitle
          eyebrow="START WITH THE RIGHT STUFF"
          title="Everything your build needs."
          copy="From the ground up to the finishing touches."
          link="Browse all materials"
        />
        <div className="category-grid">
          {categories.slice(0, 4).map((category, i) => (
            <Link
              className="category-tile"
              to={`/category/${encodeURIComponent(category.name.toLowerCase())}`}
              key={category.name}
            >
              <div className="category-image">
                <img src={category.image} alt="" />
                <span className="category-num">0{i + 1}</span>
                <span className="category-arrow">
                  <ArrowUpRight size={17} />
                </span>
              </div>
              <div className="category-tile-meta">
                <div>
                  <h3>{category.name}</h3>
                  <span>{category.count}</span>
                </div>
                <span className="category-symbol">{category.icon}</span>
              </div>
            </Link>
          ))}
        </div>
        <div className="category-more">
          {categories.slice(4).map((cat) => (
            <Link
              to={`/category/${encodeURIComponent(cat.name.toLowerCase())}`}
              key={cat.name}
            >
              <span>{cat.icon}</span>
              {cat.name}
              <ArrowRight size={14} />
            </Link>
          ))}
        </div>
      </section>
      <section className="featured-section">
        <div className="content-section">
          <SectionTitle
            eyebrow="GOOD THINGS, WELL SOURCED"
            title="A few builder favourites."
            copy="Picked for quality. Priced with care. Ready for your next big idea."
            link="See everything"
          />
          <div className="product-grid">
            {featured.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>
        </div>
      </section>
      <section className="promise-section" id="how-it-works">
        <div className="promise-picture">
          <img
            src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=85"
            alt="Craftspeople building a thoughtful home"
          />
          <div className="promise-caption">
            A little more care, in every corner.
          </div>
        </div>
        <div className="promise-copy">
          <span className="eyebrow">A BETTER WAY TO BUILD</span>
          <h2>
            Good work starts
            <br />
            with <em>good people.</em>
          </h2>
          <p>
            Construction is personal. It deserves a marketplace that feels the
            same way. We bring careful makers, honest suppliers, and people
            building their dreams a little closer together.
          </p>
          <ul>
            <li>
              <Check /> Only verified, local suppliers
            </li>
            <li>
              <Check /> Clear pricing. No last-minute surprises.
            </li>
            <li>
              <Check /> Real people, here when you need us
            </li>
          </ul>
          <Link to="/vendors" className="button button-dark">
            Meet the people behind it <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <section className="vendor-spotlight content-section">
        <SectionTitle
          eyebrow="GOOD PEOPLE, GOOD WORK"
          title="Your local experts."
          copy="The kind of partners who pick up the phone—and take pride in what they sell."
          link="Meet all vendors"
          to="/vendors"
        />
        <div className="vendor-row">
          {vendors.slice(0, 3).map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} compact />
          ))}
        </div>
      </section>
      <section className="cta-banner">
        <div>
          <span className="eyebrow">READY WHEN YOU ARE</span>
          <h2>
            Whatever you're building,
            <br />
            <em>start here.</em>
          </h2>
        </div>
        <Link to="/marketplace" className="button button-light">
          Find your materials <ArrowRight size={16} />
        </Link>
        <span className="cta-orbit orbit-one" />
        <span className="cta-orbit orbit-two" />
      </section>
    </div>
  );
}

function MarketplacePage() {
  const { products, loading, offline } = useCatalog();
  const [params, setParams] = useSearchParams();
  const { slug } = useParams();
  const [sort, setSort] = useState("featured");
  const [selected, setSelected] = useState<string[]>([]);
  const term = params.get("q")?.toLowerCase() || "";
  const category = slug ? decodeURIComponent(slug).replace(/-/g, " ") : "";
  const results = products.filter((product) => {
    const productCategory = getCategoryName(product.category);
    const matchesCategory =
      !category ||
      productCategory.toLowerCase().includes(category.toLowerCase());
    const matchesSearch =
      !term ||
      `${product.name} ${productCategory} ${product.vendor}`
        .toLowerCase()
        .includes(term);
    const matchesFilter =
      selected.length === 0 || selected.includes(productCategory);
    return matchesCategory && matchesSearch && matchesFilter;
  });
  const sorted = [...results].sort((a, b) =>
    sort === "price-low"
      ? a.price - b.price
      : sort === "price-high"
        ? b.price - a.price
        : sort === "rating"
          ? b.rating - a.rating
          : 0,
  );
  return (
    <div className="catalog-page content-section">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} /> <span>{category || "Materials"}</span>
      </div>
      <div className="catalog-heading">
        <div>
          <span className="eyebrow">THE GOOD STUFF, ALL IN ONE PLACE</span>
          <h1>
            {category
              ? titleCase(category)
              : term
                ? `Results for “${params.get("q")}”`
                : "Materials for the way you build."}
          </h1>
          <p>Carefully sourced. Fairly priced. Delivered when it matters.</p>
        </div>
        <span className="catalog-count">
          {results.length} thoughtfully chosen products
        </span>
      </div>
      <div className="catalog-toolbar">
        <div className="filter-chips">
          <button
            className="filter-trigger"
            onClick={() => setSelected([])}
            aria-label="Clear category filters"
          >
            <SlidersHorizontal size={15} /> Clear filters
          </button>
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat.name}
              className={selected.includes(cat.name) ? "chip selected" : "chip"}
              onClick={() =>
                setSelected((value) =>
                  value.includes(cat.name)
                    ? value.filter((v) => v !== cat.name)
                    : [...value, cat.name],
                )
              }
            >
              {cat.name}
            </button>
          ))}
        </div>
        <label className="sort-select">
          Sort by{" "}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      {offline && (
        <div className="offline-note">
          <span className="note-dot" /> Showing our curated demo catalogue while
          we reconnect to the marketplace.
        </div>
      )}
      {loading ? (
        <div className="loading-state">
          <span className="spinner" /> Finding good things for your build…
        </div>
      ) : sorted.length ? (
        <div className="product-grid catalog-grid">
          {sorted.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing here just yet."
          copy="Try another search or clear the filters to see all materials."
          action="Clear filters"
          onClick={() => {
            setSelected([]);
            setParams({});
          }}
        />
      )}
    </div>
  );
}

function ProductPage() {
  const { id } = useParams();
  const { products, vendors } = useCatalog();
  const product = products.find((item) => item.id === id);
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState("details");
  const navigate = useNavigate();
  if (!product)
    return (
      <EmptyState
        title="We couldn't find that material."
        copy="It may have moved. Browse our collection to find something just right."
        action="Browse materials"
        onClick={() => navigate("/marketplace")}
      />
    );
  const vendor = vendors.find((item) => item.id === product.vendorId);
  return (
    <div className="content-section product-detail-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <Link to="/marketplace">Materials</Link>
        <ChevronRight size={13} />
        <span>{product.name}</span>
      </div>
      <div className="product-detail">
        <div className="detail-image">
          <img
            src={
              product.image?.trim() ||
              "https://placehold.co/600x400?text=Go+Nirman"
            }
            alt={product.name}
            loading="lazy"
          />
          <span className="image-tag">
            <ShieldCheck size={14} /> VERIFIED MATERIAL
          </span>
        </div>
        <div className="detail-copy">
          <Link
            to={`/category/${encodeURIComponent(getCategoryName(product.category).toLowerCase())}`}
            className="eyebrow"
          >
            {getCategoryName(product.category).toUpperCase()}
          </Link>
          <h1>{product.name}</h1>
          <div className="detail-rating">
            <span className="rating">
              <Star size={15} fill="currentColor" /> {product.rating}
            </span>
            <span>{product.reviews} verified reviews</span>
            <span className="stock-tag">
              <span className="note-dot" /> In stock
            </span>
          </div>
          <div className="detail-price">
            ₹{product.price.toLocaleString("en-IN")}{" "}
            <span>/ {product.unit}</span>
          </div>
          <p className="detail-desc">{product.description}</p>
          <div className="delivery-card">
            <Truck size={19} />
            <div>
              <b>Delivered to your site</b>
              <span>Check delivery availability at checkout</span>
            </div>
            <MapPin size={16} className="delivery-pin" />
          </div>
          <div className="purchase-row">
            <div className="quantity-control">
              <button onClick={() => setQuantity((v) => Math.max(1, v - 1))}>
                <Minus size={14} />
              </button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((v) => v + 1)}>
                <Plus size={14} />
              </button>
            </div>
            <button
              className="button button-dark add-cart-btn"
              onClick={() => {
                add(product, quantity);
                notify("Added to your cart");
              }}
            >
              Add to cart · ₹
              {(product.price * quantity).toLocaleString("en-IN")}{" "}
              <ShoppingBag size={16} />
            </button>
            <button
              className="save-detail"
              onClick={(event) => {
                event.currentTarget.classList.toggle("saved");
                notify("Saved to your wishlist");
              }}
            >
              <Heart size={18} />
            </button>
          </div>
          <div className="vendor-mini">
            <img
              src={vendor?.image || "https://placehold.co/100x100?text=Vendor"}
              alt={product.vendor}
            />
            <div>
              <span>SOLD BY</span>
              <Link to={`/vendor/${product.vendorId}`}>
                {product.vendor} <BadgeCheck size={14} />
              </Link>
              <small>Trusted local supplier · {vendor?.location}</small>
            </div>
            <Link to={`/vendor/${product.vendorId}`} className="vendor-chevron">
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </div>
      <div className="details-tabs">
        <div className="tab-buttons">
          <button
            className={tab === "details" ? "tab-active" : ""}
            onClick={() => setTab("details")}
          >
            Product details
          </button>
          <button
            className={tab === "delivery" ? "tab-active" : ""}
            onClick={() => setTab("delivery")}
          >
            Delivery & returns
          </button>
          <button
            className={tab === "reviews" ? "tab-active" : ""}
            onClick={() => setTab("reviews")}
          >
            Reviews ({product.reviews})
          </button>
        </div>
        <div className="tab-content">
          {tab === "details" ? (
            <>
              <h3>Made for work that lasts.</h3>
              <p>{product.description}</p>
              <div className="spec-grid">
                {product.specs.map((spec) => (
                  <span key={spec}>
                    <Check size={15} />
                    {spec}
                  </span>
                ))}
              </div>
            </>
          ) : tab === "delivery" ? (
            <>
              <h3>A reliable arrival, right to your site.</h3>
              <p>
                Delivery estimates and charges are confirmed for your pin code
                at checkout. Our vendor partners coordinate directly with your
                site team to find a suitable delivery window.
              </p>
            </>
          ) : (
            <>
              <h3>Good things builders are saying.</h3>
              <p>
                “
                {product.rating > 4.7
                  ? "Quality was exactly as promised and the delivery was right on time."
                  : "Good quality and fair pricing. Would order again."}
                ”
              </p>
              <div className="rating">
                <Star size={14} fill="currentColor" /> {product.rating} out of 5
                · {product.reviews} verified reviews
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function VendorCard({
  vendor,
  compact = false,
}: {
  vendor: Vendor;
  compact?: boolean;
}) {
  return (
    <Link
      to={`/vendor/${vendor.id}`}
      className={`vendor-card ${compact ? "vendor-card-compact" : ""}`}
    >
      <div className="vendor-card-image">
        <img src={vendor.image} alt="" />
        <span className="verified-tag">
          <BadgeCheck size={13} /> VERIFIED
        </span>
      </div>
      <div className="vendor-card-content">
        <div className="vendor-card-heading">
          <h3>{vendor.name}</h3>
          <ArrowUpRight size={17} />
        </div>
        <span className="vendor-specialty">{vendor.specialty}</span>
        <div className="vendor-card-meta">
          <span>
            <Star size={13} fill="currentColor" /> {vendor.rating}{" "}
            <small>({vendor.reviews})</small>
          </span>
          <span>
            <MapPin size={13} /> {vendor.location}
          </span>
        </div>
        {!compact && (
          <div className="vendor-card-bottom">
            {vendor.products} products{" "}
            <span>{vendor.years} years serving builders</span>
          </div>
        )}
      </div>
    </Link>
  );
}

function VendorsPage() {
  const { vendors, loading } = useCatalog();
  const [search, setSearch] = useState("");
  const list = vendors.filter((vendor) =>
    `${vendor.name} ${vendor.specialty} ${vendor.location}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="vendors-page content-section">
      <div className="vendor-hero">
        <div>
          <span className="eyebrow">THE PEOPLE BEHIND THE MATERIALS</span>
          <h1>
            Good work takes
            <br />
            <em>good people.</em>
          </h1>
          <p>
            Meet the trusted local suppliers making better building possible,
            one project at a time.
          </p>
        </div>
        <div className="vendor-hero-art">
          <img
            src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=85"
            alt="A team working together on a construction site"
          />
          <span>
            LOCAL KNOW-HOW.
            <br />
            GENUINELY GOOD PEOPLE.
          </span>
        </div>
      </div>
      <div className="vendor-list-toolbar">
        <div>
          <span className="eyebrow">YOUR LOCAL PARTNERS</span>
          <h2>Meet the makers.</h2>
        </div>
        <label className="vendor-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, specialty or place"
          />
        </label>
      </div>
      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          Finding your local suppliers…
        </div>
      ) : list.length ? (
        <div className="vendors-grid">
          {list.map((vendor) => (
            <VendorCard vendor={vendor} key={vendor.id} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No vendors found."
          copy="Try another name, specialty or location."
          action="Clear search"
          onClick={() => setSearch("")}
        />
      )}
      <div className="vendor-invite">
        <div className="invite-icon">
          <Store />
        </div>
        <div>
          <span className="eyebrow">HAVE A BUSINESS THAT BUILDS?</span>
          <h3>Good work deserves to be seen.</h3>
          <p>
            Join our community of trusted local suppliers and meet builders who
            care about quality.
          </p>
        </div>
        <Link to="/auth" className="button button-dark">
          Become a vendor <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}

function VendorPage() {
  const { id } = useParams();
  const { products, vendors } = useCatalog();
  const vendor = vendors.find((item) => item.id === id);
  if (!vendor)
    return (
      <EmptyState
        title="Vendor not found."
        copy="Explore all our trusted local suppliers instead."
        action="Browse vendors"
        onClick={() => window.location.assign("/vendors")}
      />
    );
  const inventory = products.filter(
    (product) => product.vendorId === vendor.id,
  );
  return (
    <div className="content-section vendor-detail-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <Link to="/vendors">Vendors</Link>
        <ChevronRight size={13} />
        <span>{vendor.name}</span>
      </div>
      <div className="vendor-profile">
        <img src={vendor.image} alt={vendor.name} />
        <div className="vendor-profile-copy">
          <span className="verified-tag">
            <BadgeCheck size={13} /> VERIFIED LOCAL PARTNER
          </span>
          <h1>{vendor.name}</h1>
          <p className="vendor-profile-specialty">{vendor.specialty}</p>
          <div className="vendor-profile-facts">
            <span>
              <MapPin size={15} />
              {vendor.location}
            </span>
            <span>
              <Star size={15} fill="currentColor" />
              {vendor.rating} · {vendor.reviews} reviews
            </span>
            <span>
              <BriefcaseBusiness size={15} />
              {vendor.years} years in business
            </span>
          </div>
          <p className="vendor-profile-story">
            A trusted local partner for builders across Bengaluru. Known for
            dependable quality, thoughtful service, and a genuine commitment to
            every project.
          </p>
          <div className="vendor-profile-actions">
            <button
              className="button button-dark"
              onClick={() => notify("Your message has been sent to the vendor")}
            >
              Contact vendor <ArrowRight size={15} />
            </button>
            <button
              className="button button-outline"
              onClick={() => notify("Vendor saved to your favourites")}
            >
              <Heart size={15} /> Save vendor
            </button>
          </div>
        </div>
      </div>
      <SectionTitle
        eyebrow="THEIR PICKS"
        title="Materials from this vendor."
        copy={`${inventory.length} items ready for your next project.`}
      />
      <div className="product-grid">
        {inventory.map((product, i) => (
          <ProductCard key={product.id} product={product} index={i} />
        ))}
      </div>
    </div>
  );
}

function ComparePage() {
  const { products } = useCatalog();
  const [ids, setIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("gn-compare") || "[]") as string[];
    } catch {
      return [];
    }
  });
  const selected = products.filter((product) => ids.includes(product.id));
  function remove(id: string) {
    const next = ids.filter((value) => value !== id);
    setIds(next);
    localStorage.setItem("gn-compare", JSON.stringify(next));
  }
  return (
    <div className="content-section compare-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <span>Compare materials</span>
      </div>
      <SectionTitle
        eyebrow="MAKE THE RIGHT CALL"
        title="Compare your shortlist."
        copy="A little clarity goes a long way."
      />
      {selected.length < 2 ? (
        <div className="compare-empty">
          <div className="empty-icon">
            <SlidersHorizontal />
          </div>
          <h3>Two heads—and materials—are better than one.</h3>
          <p>
            Add at least two products to compare quality, price, and details
            side by side.
          </p>
          <Link to="/marketplace" className="button button-dark">
            Find materials to compare <ArrowRight size={15} />
          </Link>
          {selected.length === 1 && (
            <div className="compare-selected">
              <span>On your list: {selected[0].name}</span>
              <button onClick={() => remove(selected[0].id)}>Remove</button>
            </div>
          )}
        </div>
      ) : (
        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>THE DETAILS</th>
                {selected.map((product) => (
                  <th key={product.id}>
                    <button
                      className="remove-compare"
                      onClick={() => remove(product.id)}
                      aria-label="Remove from comparison"
                    >
                      <X size={14} />
                    </button>
                    <img src={product.image} alt="" />
                    <span>{getCategoryName(product.category)}</span>
                    <Link to={`/product/${product.id}`}>{product.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Price</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    <b>₹{item.price.toLocaleString("en-IN")}</b>
                    <small> / {item.unit}</small>
                  </td>
                ))}
              </tr>
              <tr>
                <th>Rating</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    <span className="rating">
                      <Star size={14} fill="currentColor" />
                      {item.rating}
                    </span>
                    <small> · {item.reviews} reviews</small>
                  </td>
                ))}
              </tr>
              <tr>
                <th>Sold by</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    <Link to={`/vendor/${item.vendorId}`}>{item.vendor}</Link>
                  </td>
                ))}
              </tr>
              <tr>
                <th>Availability</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    <span className="stock-tag">
                      <span className="note-dot" /> In stock
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <th>Details</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    {item.specs.slice(0, 3).map((spec) => (
                      <span className="compare-spec" key={spec}>
                        <Check size={13} />
                        {spec}
                      </span>
                    ))}
                  </td>
                ))}
              </tr>
              <tr>
                <th>Next step</th>
                {selected.map((item) => (
                  <td key={item.id}>
                    <Link
                      className="button button-dark compare-buy"
                      to={`/product/${item.id}`}
                    >
                      View details <ArrowRight size={14} />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CartPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const shipping = cart.subtotal >= 5000 || cart.subtotal === 0 ? 0 : 250;
  return (
    <div className="content-section cart-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <span>Your cart</span>
      </div>
      <div className="cart-heading">
        <div>
          <span className="eyebrow">YOUR NEXT BIG THING STARTS HERE</span>
          <h1>
            Your cart<span className="cart-count"> ({cart.count})</span>
          </h1>
        </div>
        <Link to="/marketplace" className="text-link">
          Keep exploring <ArrowRight size={15} />
        </Link>
      </div>
      {!cart.items.length ? (
        <EmptyState
          title="Your cart is waiting for a good idea."
          copy="Explore carefully sourced materials from trusted local suppliers."
          action="Explore materials"
          onClick={() => navigate("/marketplace")}
        />
      ) : (
        <div className="cart-layout">
          <div className="cart-list">
            <div className="cart-list-head">
              <span>YOUR MATERIALS</span>
              <span>
                {cart.items.length} {cart.items.length === 1 ? "item" : "items"}
              </span>
            </div>
            {cart.items.map(({ product, quantity }) => (
              <article className="cart-item" key={product.id}>
                <Link to={`/product/${product.id}`} className="cart-item-image">
                  <img src={product.image} alt={product.name} />
                </Link>
                <div className="cart-item-details">
                  <Link
                    to={`/product/${product.id}`}
                    className="cart-item-name"
                  >
                    {product.name}
                  </Link>
                  <span>
                    {getCategoryName(product.category)} · {product.unit}
                  </span>
                  <small>Sold by {product.vendor}</small>
                </div>
                <div className="quantity-control cart-quantity">
                  <button
                    onClick={() => cart.quantity(product.id, -1)}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    onClick={() => cart.quantity(product.id, 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <strong className="cart-line-price">
                  ₹{(product.price * quantity).toLocaleString("en-IN")}
                </strong>
                <button
                  className="cart-remove"
                  onClick={() => cart.remove(product.id)}
                  aria-label={`Remove ${product.name}`}
                >
                  <X size={17} />
                </button>
              </article>
            ))}
            <div className="cart-assurance">
              <ShieldCheck size={17} /> Every supplier is verified. Every price
              is clear.
            </div>
          </div>
          <aside className="order-summary">
            <span className="eyebrow">A CLEAR PICTURE</span>
            <h3>Order summary</h3>
            <div className="summary-row">
              <span>Materials subtotal</span>
              <span>₹{cart.subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="summary-row">
              <span>Delivery</span>
              <span>
                {shipping === 0 ? (
                  <b className="free-label">On us</b>
                ) : (
                  `₹${shipping}`
                )}
              </span>
            </div>
            <div className="summary-delivery">
              <Truck size={15} />
              <span>
                {shipping === 0
                  ? "Delivery details at checkout"
                  : "Free delivery on orders above ₹5,000"}
              </span>
            </div>
            <div className="summary-total">
              <b>Total before taxes</b>
              <strong>
                ₹{(cart.subtotal + shipping).toLocaleString("en-IN")}
              </strong>
            </div>
            <button
              className="button button-dark checkout-btn"
              onClick={() => navigate("/checkout")}
            >
              Make it happen <ArrowRight size={16} />
            </button>
            <p className="secure-note">
              <ShieldCheck size={13} /> Secure checkout. No surprises.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

function CheckoutPage() {
  const cart = useCart();
  const { user,role } = useAuth();
  const navigate = useNavigate();
  const [address, setAddress] = useState("");
  const [locating, setLocating] = useState(false);
  const [payment, setPayment] = useState("UPI / online payment");
  const [processing, setProcessing] = useState(false);
  const [complete, setComplete] = useState("");

  async function handleDetectLocation() {
    setLocating(true);
    try {
      const detected = await detectDeliveryAddress();
      setAddress(detected);
      notify("Location detected — verify plot/site details before ordering");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Unable to detect location",
      );
    } finally {
      setLocating(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!cart.items.length) {
      navigate("/marketplace");
      return;
    }
    if (!address.trim()) {
      notify("Please enter your delivery address");
      return;
    }
    if (!localStorage.getItem("gonirman_token")) {
      notify("Please sign in as a customer to place an order");
      navigate("/auth");
      return;
    }
    if (role !== "customer") {
      notify("Only customer accounts can place orders");
      return;
    }
    setProcessing(true);
    try {
      const existingCart = await getCart();
      const existingById = new Map<string, number>(
        Array.isArray(existingCart)
          ? existingCart
              .filter((row: any) => row?.product?.id != null)
              .map((row: any) => [
                String(row.product.id),
                Number(row.quantity ?? 0),
              ])
          : [],
      );

      for (const item of cart.items) {
        const key = String(item.product.id);
        const currentQty = existingById.get(key);
        if (currentQty == null) {
          await addCartItem(item.product.id, item.quantity);
        } else if (currentQty !== item.quantity) {
          await updateCartItem(item.product.id, item.quantity);
        }
      }

      const result = await checkoutApi(address.trim(), payment);
      const orderId = String(result?.order?.id ?? result?.id ?? "NEW");
      setComplete(orderId);
      cart.clear();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Checkout failed");
    } finally {
      setProcessing(false);
    }
  }

  if (complete) {
    return (
      <div className="checkout-success content-section">
        <div className="success-mark">
          <Check size={30} />
        </div>
        <span className="eyebrow">IT'S OFFICIAL</span>
        <h1>
          Your next big thing
          <br />
          <em>is underway.</em>
        </h1>
        <p>
          Order <b>#{complete}</b> is confirmed. Your local suppliers will be in
          touch with delivery details shortly.
        </p>
        <Link to="/dashboard/orders" className="button button-dark">
          Follow your order <ArrowRight size={15} />
        </Link>
        <small>Order placed via Go Nirman backend API.</small>
      </div>
    );
  }

  return (
    <div className="content-section checkout-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <Link to="/cart">Your cart</Link>
        <ChevronRight size={13} />
        <span>Checkout</span>
      </div>
      <div className="checkout-title">
        <span className="eyebrow">THE LAST FEW DETAILS</span>
        <h1>Let's get it to your site.</h1>
      </div>
      <form className="checkout-layout" onSubmit={submit}>
        <div className="checkout-form">
          <label className="form-field">
            Full name
            <input
              required
              placeholder="Your name"
              defaultValue={user?.name || ""}
            />
          </label>
          <label className="form-field">
            Phone number
            <input required type="tel" placeholder="+91 98765 43210" />
          </label>

          <div className="checkout-step">
            <span>03</span>
            <div>
              <h3>Where should it go?</h3>
              <p>Tell us where your materials need to be.</p>
            </div>
          </div>
          <label className="form-field full-field">
            <span className="address-label-row">
              Delivery address
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  void handleDetectLocation();
                }}
                disabled={locating}
              >
                <MapPin size={14} />{" "}
                {locating ? "Detecting…" : "Use current location"}
              </button>
            </span>
            <textarea
              required
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Site address, landmark and pin code"
            />
          </label>
          <div className="checkout-step payment-step">
            <span>04</span>
            <div>
              <h3>How would you like to pay?</h3>
              <p>Choose your preferred payment method.</p>
            </div>
          </div>
          <div className="payment-options">
            {["UPI / online payment", "Cash on delivery", "Bank transfer"].map(
              (option, i) => (
                <label
                  className={
                    payment === option
                      ? "payment-option checked"
                      : "payment-option"
                  }
                  key={option}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={payment === option}
                    onChange={() => setPayment(option)}
                  />
                  <span className="payment-icon">
                    {i === 0 ? (
                      <Zap size={17} />
                    ) : i === 1 ? (
                      <CreditCard size={17} />
                    ) : (
                      <Box size={17} />
                    )}
                  </span>
                  <span>{option}</span>
                  {payment === option && <Check size={15} />}
                </label>
              ),
            )}
          </div>
          <button
            className="button button-dark place-order"
            type="submit"
            disabled={processing || !cart.items.length}
          >
            {processing ? "Confirming your order…" : "Place your order"}{" "}
            {!processing && <ArrowRight size={16} />}
          </button>
          <p className="secure-note">
            <ShieldCheck size={13} /> Your details are kept safe and secure.
          </p>
        </div>
        <aside className="order-summary checkout-summary">
          <span className="eyebrow">YOUR MATERIALS</span>
          <h3>Order summary</h3>
          {cart.items.map((item) => (
            <div className="checkout-item" key={item.product.id}>
              <img src={item.product.image} alt="" />
              <div>
                <b>{item.product.name}</b>
                <span>
                  Qty {item.quantity} · {item.product.unit}
                </span>
              </div>
              <strong>
                ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
              </strong>
            </div>
          ))}
          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{cart.subtotal.toLocaleString("en-IN")}</span>
          </div>
          <div className="summary-row">
            <span>Delivery</span>
            <span>{cart.subtotal >= 5000 ? "On us" : "₹250"}</span>
          </div>
          <div className="summary-total">
            <b>Total</b>
            <strong>
              ₹
              {(
                cart.subtotal + (cart.subtotal >= 5000 ? 0 : 250)
              ).toLocaleString("en-IN")}
            </strong>
          </div>
          <p className="secure-note">
            <Truck size={14} /> Delivery timing confirmed after order.
          </p>
        </aside>
      </form>
    </div>
  );
}

function AuthPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes("@")) {
      notify("Enter a valid email address");
      return;
    }
    try {
      const auth =
        mode === "register"
          ? await registerApi({
              name: name.trim() || email.split("@")[0] || "Builder",
              email: email.trim(),
              password,
              phone: phone.trim(),
            })
          : await loginApi(email.trim(), password);
      const currentUser = auth.user || (await getCurrentUser());
      setSubmitted(true);
      signIn(currentUser);
      const nextRole = normalizeRole(currentUser.role);
      window.setTimeout(() => navigate(dashboardPathForRole(nextRole)), 450);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Authentication failed");
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-picture">
        <img
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=88"
          alt="A thoughtfully built home"
        />
        <div className="auth-picture-overlay">
          <span>
            BETTER BUILDING
            <br />
            STARTS WITH
            <br />
            <em>good people.</em>
          </span>
          <small>Find yours here.</small>
        </div>
      </div>
      <div className="auth-form-wrap">
        <Link to="/" className="back-home">
          <ArrowLeft size={15} /> Back to the good stuff
        </Link>
        <span className="eyebrow">WELCOME TO GO NIRMAN</span>
        <h1>
          {submitted
            ? "You’re all set."
            : mode === "login"
              ? "Good to have you."
              : "Create your account."}
        </h1>
        <p>
          {submitted
            ? "Taking you to your workspace…"
            : "Sign in with your Go Nirman account."}
        </p>
        {submitted ? (
          <div className="loading-state">
            <span className="spinner" /> Setting up your space…
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-mode-toggle">
              <button
                type="button"
                className={mode === "login" ? "chip selected" : "chip"}
                onClick={() => setMode("login")}
              >
                Sign in
              </button>
              <button
                type="button"
                className={mode === "register" ? "chip selected" : "chip"}
                onClick={() => setMode("register")}
              >
                Register
              </button>
            </div>
            {mode === "register" && (
              <>
                <label className="form-field">
                  Your name
                  <input
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="How should we call you?"
                  />
                </label>
                <label className="form-field">
                  Phone number
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </label>
              </>
            )}
            <label className="form-field">
              Email address
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@somewhere.com"
              />
            </label>
            <label className="form-field">
              Password
              <input
                required
                type="password"
                minLength={4}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 4 characters"
              />
            </label>
            <button className="button button-dark auth-submit" type="submit">
              {mode === "login" ? "Sign in" : "Create account"}{" "}
              <ArrowRight size={16} />
            </button>
            <small className="auth-fineprint">
              By continuing, you agree to our Terms of Service and Privacy
              Policy.
            </small>
          </form>
        )}
        <div className="auth-help">
          <CircleHelp size={15} /> Need a hand?{" "}
          <a href="mailto:hello@gonirman.in">We're just a message away.</a>
        </div>
      </div>
    </div>
  );
}

const roleConfig: Record<
  UiRole,
  {
    title: string;
    base: string;
    nav: { label: string; path: string; icon: typeof LayoutDashboard }[];
  }
> = {
  customer: {
    title: "Your space",
    base: "/dashboard",
    nav: [
      { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
      { label: "My orders", path: "/dashboard/orders", icon: Package },
      { label: "Quotations", path: "/dashboard/quotes", icon: FileText },
      { label: "Saved materials", path: "/dashboard/wishlist", icon: Heart },
      { label: "Addresses", path: "/dashboard/addresses", icon: MapPin },
      {
        label: "Account settings",
        path: "/dashboard/settings",
        icon: UserRound,
      },
    ],
  },
  vendor: {
    title: "Vendor studio",
    base: "/vendor/dashboard",
    nav: [
      { label: "Overview", path: "/vendor/dashboard", icon: LayoutDashboard },
      { label: "My products", path: "/vendor/dashboard/products", icon: Box },
      { label: "Quotations", path: "/vendor/dashboard/quotes", icon: FileText },
      {
        label: "Orders",
        path: "/vendor/dashboard/orders",
        icon: ClipboardList,
      },
      { label: "Customers", path: "/vendor/dashboard/customers", icon: Users },
      {
        label: "Store profile",
        path: "/vendor/dashboard/profile",
        icon: Store,
      },
    ],
  },
  admin: {
    title: "Admin console",
    base: "/admin",
    nav: [
      { label: "Overview", path: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Products", path: "/admin/products", icon: Box },
      { label: "Vendors", path: "/admin/vendors", icon: Store },
      { label: "Customers", path: "/admin/users", icon: Users },
      { label: "Orders", path: "/admin/orders", icon: ClipboardList },
      { label: "Settings", path: "/admin/settings", icon: SlidersHorizontal },
    ],
  },
  operations: {
    title: "Operations",
    base: "/operations",
    nav: [
      { label: "Overview", path: "/operations", icon: LayoutDashboard },
      { label: "Deliveries", path: "/operations/deliveries", icon: Truck },
      { label: "Quotations", path: "/operations/quotes", icon: FileText },
      { label: "Inventory", path: "/operations/inventory", icon: Box },
      { label: "Vendors", path: "/operations/vendors", icon: Store },
      { label: "Support queue", path: "/operations/support", icon: CircleHelp },
    ],
  },
};

function DashboardPage({ role }: { role: UiRole }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { products, vendors, refresh: refreshCatalog } = useCatalog();
  const config = roleConfig[role];
  const [statsData, setStatsData] = useState<Record<string, any> | null>(null);
  const [ordersData, setOrdersData] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminVendors, setAdminVendors] = useState<any[]>([]);

  useEffect(() => {
    if (!user) navigate("/auth");
  }, [user, navigate]);

  useEffect(() => {
    if (!user || !localStorage.getItem("gonirman_token")) return;
    let active = true;
    const dashCall =
      role === "admin"
        ? getAdminDashboard()
        : role === "operations"
          ? getOperationsDashboard()
          : role === "vendor"
            ? getVendorDashboard()
            : getCustomerDashboard();
    dashCall
      .then((d) => {
        if (active) setStatsData(d);
      })
      .catch(() => {});

    const ordersCall = role === "vendor" ? getVendorOrders() : getOrders();
    ordersCall
      .then((rows) => {
        if (active && Array.isArray(rows)) setOrdersData(rows);
      })
      .catch(() => {});

    if (role === "admin") {
      getAdminUsers()
        .then((rows) => {
          if (active && Array.isArray(rows)) setAdminUsers(rows);
        })
        .catch(() => {});
      getAdminVendors()
        .then((rows) => {
          if (active && Array.isArray(rows)) setAdminVendors(rows);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user, role]);

  if (!user)
    return (
      <div className="loading-state dashboard-loading">
        <span className="spinner" />
        Opening your workspace…
      </div>
    );
  const title =
    config.nav.find((item) => item.path === location.pathname)?.label ||
    "Overview";
  const customer = role === "customer";
  const vendor = role === "vendor";
  const admin = role === "admin";
  const datasets = [
    { label: "Mon", orders: 18, revenue: 34000 },
    { label: "Tue", orders: 24, revenue: 42000 },
    { label: "Wed", orders: 19, revenue: 38000 },
    { label: "Thu", orders: 31, revenue: 57000 },
    { label: "Fri", orders: 26, revenue: 49000 },
    { label: "Sat", orders: 38, revenue: 68000 },
    { label: "Sun", orders: 32, revenue: 61000 },
  ];
  const isOrders = location.pathname.endsWith("/orders");
  const isQuotes = location.pathname.endsWith("/quotes");
  const isProducts = location.pathname.endsWith("/products");
  const isWishlist = location.pathname.endsWith("/wishlist");
  const isAddresses = location.pathname.endsWith("/addresses");
  const isVendors = location.pathname.endsWith("/vendors");
  const isCustomers =
    location.pathname.endsWith("/customers") ||
    location.pathname.endsWith("/users");
  const isDeliveries = location.pathname.endsWith("/deliveries");
  const isInventory = location.pathname.endsWith("/inventory");
  const isSupport = location.pathname.endsWith("/support");
  const isProfile =
    location.pathname.endsWith("/profile") ||
    location.pathname.endsWith("/settings");
  const relevantProducts =
    customer && isWishlist ? products.slice(0, 3) : products.slice(0, 4);

  const kpis = customer
    ? [
        {
          label: "Orders",
          value: String(statsData?.orders ?? ordersData.length),
          change: "From your account",
          icon: Truck,
        },
        {
          label: "Quotations",
          value: String(statsData?.quotations ?? 0),
          change: "Active requests",
          icon: Check,
        },
        {
          label: "Unread alerts",
          value: String(statsData?.unreadNotifications ?? 0),
          change: "Notifications",
          icon: Heart,
        },
      ]
    : vendor
      ? [
          {
            label: "Products",
            value: String(statsData?.products ?? products.length),
            change: "Catalog listings",
            icon: Users,
          },
          {
            label: "Order lines",
            value: String(statsData?.orderLines ?? ordersData.length),
            change: "Fulfillment items",
            icon: ShoppingBag,
          },
          {
            label: "Low stock",
            value: String(statsData?.lowStockProducts ?? 0),
            change: "Below 10 units",
            icon: Box,
          },
        ]
      : admin
        ? [
            {
              label: "Order value",
              value: `₹${Number(statsData?.orderValue ?? 0).toLocaleString("en-IN")}`,
              change: "Active GMV",
              icon: ArrowUpRight,
            },
            {
              label: "Vendors",
              value: String(statsData?.vendors ?? vendors.length),
              change: "Registered suppliers",
              icon: Store,
            },
            {
              label: "Orders",
              value: String(statsData?.orders ?? ordersData.length),
              change: "Total orders",
              icon: Package,
            },
          ]
        : [
            {
              label: "Total orders",
              value: String(statsData?.orders ?? ordersData.length),
              change: "Marketplace orders",
              icon: Truck,
            },
            {
              label: "Active orders",
              value: String(statsData?.activeOrders ?? 0),
              change: "Confirmed / shipped",
              icon: Package,
            },
            {
              label: "Pending quotes",
              value: String(statsData?.pendingQuotations ?? 0),
              change: "Awaiting pricing",
              icon: CircleHelp,
            },
          ];

  return (
    <div className="dashboard-wrap">
      <aside className="dashboard-sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <span />
          </span>
          <span>
            go<span className="brand-light">nirman</span>
            <small>BUILD BETTER. TOGETHER.</small>
          </span>
        </Link>
        <div className="workspace-label">{config.title.toUpperCase()}</div>
        <div className="dashboard-user">
          <span className="dashboard-avatar">
            {user.name[0]?.toUpperCase()}
          </span>
          <div>
            <b>{user.name}</b>
            <small>{user.email}</small>
          </div>
          <ChevronDown size={14} />
        </div>
        <nav className="dashboard-nav">
          {config.nav.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.path ||
              (item.path !== config.base &&
                location.pathname.startsWith(`${item.path}/`));
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path === config.base ||
                  item.path === "/dashboard" ||
                  item.path === "/admin/dashboard"
                }
                className={
                  active ? "dashboard-nav-item selected" : "dashboard-nav-item"
                }
              >
                <Icon size={17} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="dashboard-sidebar-bottom">
          <Link to="/marketplace">
            <ShoppingBag size={16} /> Back to marketplace
          </Link>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            className="dashboard-logout"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <div className="dashboard-main">
        <div className="dashboard-topbar">
          <div>
            <span className="eyebrow">{dashboardDateLabel}</span>
            <h1>{title}</h1>
          </div>
          <div className="dashboard-top-actions">
            <button
              aria-label="Notifications"
              onClick={() => notify("You’re all caught up")}
            >
              <Bell size={18} />
              <i />
            </button>
            <span className="dashboard-avatar small">
              {user.name[0]?.toUpperCase()}
            </span>
          </div>
        </div>
        {isOrders || isDeliveries ? (
          <>
            <OrderFulfillmentPanel
              canManage={
                role === "admin" || role === "operations" || role === "vendor"
              }
              onNotify={notify}
              onReloadOrders={async () => {
                const rows =
                  role === "vendor"
                    ? await getVendorOrders()
                    : await getOrders();
                setOrdersData(rows);
              }}
              orders={ordersData}
            />
            <SectionTitle
              eyebrow={
                customer
                  ? "HERE’S WHERE THINGS STAND"
                  : isDeliveries
                    ? "THE ROAD AHEAD"
                    : "YOUR LATEST ACTIVITY"
              }
              title={
                isDeliveries
                  ? "Delivery schedule."
                  : customer
                    ? "Your orders."
                    : "Orders in motion."
              }
              copy="Live records from Go Nirman."
            />
            <div className="dashboard-table">
              <div className="dashboard-table-head">
                <span>ORDER</span>
                <span>PLACED</span>
                <span>DESTINATION</span>
                <span>TOTAL</span>
                <span>STATUS</span>
              </div>
              {ordersData.length ? (
                ordersData.map((order: any) => (
                  <div className="dashboard-table-row" key={order.id}>
                    <b>#{order.id}</b>
                    <span>
                      {order.createdAt
                        ? String(order.createdAt).slice(0, 10)
                        : "—"}
                    </span>
                    <span>
                      {order.deliveryAddress ||
                        order.product?.name ||
                        "Site delivery"}
                    </span>
                    <strong>
                      ₹
                      {Number(
                        order.total ?? order.unitPrice ?? 0,
                      ).toLocaleString("en-IN")}
                    </strong>
                    <span
                      className={
                        order.status === "DELIVERED"
                          ? "status-pill done"
                          : "status-pill"
                      }
                    >
                      {order.status || "PLACED"}
                    </span>
                  </div>
                ))
              ) : (
                <div className="dashboard-table-row">
                  <b>—</b>
                  <span>No orders yet</span>
                  <span>—</span>
                  <strong>₹0</strong>
                  <span className="status-pill">Empty</span>
                </div>
              )}
            </div>
          </>
        ) : isQuotes ? (
          <>
            <SectionTitle
              eyebrow="BULK PRICING"
              title="Quotations."
              copy="Request quotes, submit pricing, or accept/reject offers."
            />
            <QuotationsPanel
              role={role}
              products={products}
              onNotify={notify}
            />
          </>
        ) : isProducts && !customer ? (
          <>
            <SectionTitle
              eyebrow="YOUR CATALOGUE"
              title="Materials that move."
              copy={`${products.length} active listings across your catalogue.`}
            />
            <VendorProductsPanel
              products={products}
              onNotify={notify}
              onRefreshCatalog={refreshCatalog}
            />
          </>
        ) : isWishlist ? (
          <>
            <SectionTitle
              eyebrow="THE THINGS YOU LOVE"
              title="Your saved materials."
              copy="Keep your favourites close for when you're ready."
              link="Browse materials"
            />
            <div className="product-grid">
              {relevantProducts.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          </>
        ) : isAddresses ? (
          <>
            <SectionTitle
              eyebrow="READY FOR THE NEXT DELIVERY"
              title="Your addresses."
              copy="Keep your site details up to date."
            />
            <div className="address-card">
              <MapPin />
              <div>
                <b>Project site · Primary</b>
                <span>
                  12, Ferns City Road, Doddanekundi, Bengaluru, Karnataka 560037
                </span>
              </div>
              <button onClick={() => notify("Address editing is ready")}>
                Edit
              </button>
            </div>
          </>
        ) : isVendors && (admin || role === "operations") ? (
          <>
            <SectionTitle
              eyebrow="OUR PARTNER COMMUNITY"
              title="Local partners."
              copy={`${adminVendors.length || vendors.length} suppliers.`}
            />
            <div className="dashboard-table">
              <div className="dashboard-table-head">
                <span>VENDOR</span>
                <span>LOCATION</span>
                <span>STATUS</span>
                <span>ACTION</span>
                <span>ID</span>
              </div>
              {(adminVendors.length ? adminVendors : vendors).map(
                (item: any) => {
                  const activeFlag = Boolean(item.active ?? item.verified);
                  return (
                    <div className="dashboard-table-row" key={item.id}>
                      <b>{item.businessName || item.name}</b>
                      <span>{item.address || item.location}</span>
                      <span
                        className={
                          activeFlag ? "status-pill done" : "status-pill"
                        }
                      >
                        {activeFlag ? "Active" : "Inactive"}
                      </span>
                      <button
                        className="status-pill"
                        onClick={async () => {
                          await setVendorActive(String(item.id), !activeFlag);
                          const refreshed = await getAdminVendors();
                          setAdminVendors(refreshed);
                          notify("Vendor status updated");
                        }}
                      >
                        {activeFlag ? "Deactivate" : "Activate"}
                      </button>
                      <span>#{item.id}</span>
                    </div>
                  );
                },
              )}
            </div>
          </>
        ) : isCustomers ? (
          <>
            <SectionTitle
              eyebrow="PEOPLE BUILDING WITH US"
              title="Users."
              copy={`${adminUsers.length} registered accounts.`}
            />
            <div className="dashboard-table">
              <div className="dashboard-table-head">
                <span>USER</span>
                <span>EMAIL</span>
                <span>ROLE</span>
                <span>PHONE</span>
                <span>ID</span>
              </div>
              {adminUsers.map((u: any) => (
                <div className="dashboard-table-row customer-row" key={u.id}>
                  <span>
                    <b>{u.name}</b>
                  </span>
                  <span>{u.email}</span>
                  <span>{u.role}</span>
                  <strong>{u.phone || "—"}</strong>
                  <span className="status-pill done">#{u.id}</span>
                </div>
              ))}
            </div>
          </>
        ) : isInventory ? (
          <>
            <SectionTitle
              eyebrow="STOCK THAT SHOWS UP"
              title="Inventory overview."
              copy="Keep a close eye on materials and availability."
            />
            <div className="dashboard-table">
              <div className="dashboard-table-head product-table-head">
                <span>MATERIAL</span>
                <span>PRICE</span>
                <span>AVAILABLE</span>
                <span>RATING</span>
                <span>STATUS</span>
              </div>
              {products.map((product) => (
                <div
                  className="dashboard-table-row product-table-row"
                  key={product.id}
                >
                  <span className="dashboard-product">
                    <img src={product.image} alt="" />
                    {product.name}
                  </span>
                  <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                  <span>{product.stock} units</span>
                  <span>
                    <Star size={13} fill="currentColor" /> {product.rating}
                  </span>
                  <span className="status-pill done">In stock</span>
                </div>
              ))}
            </div>
          </>
        ) : isSupport ? (
          <EmptyState
            title="Support queue is clear."
            copy="Connect a ticketing endpoint when ready."
            action="Back to overview"
            onClick={() => navigate(config.base)}
          />
        ) : isProfile ? (
          <>
            <SectionTitle
              eyebrow="A LITTLE ABOUT YOUR BUSINESS"
              title={vendor ? "Your store profile." : "Your account."}
              copy="Keep your details current."
            />
            <form
              className="profile-form"
              onSubmit={(event) => {
                event.preventDefault();
                notify("Your profile has been saved");
              }}
            >
              <label className="form-field">
                Display name
                <input defaultValue={user.name} />
              </label>
              <label className="form-field">
                Email address
                <input type="email" defaultValue={user.email} />
              </label>
              <label className="form-field">
                Business / site location
                <input defaultValue="Bengaluru, Karnataka" />
              </label>
              <label className="form-field">
                Contact phone
                <input
                  type="tel"
                  defaultValue={(user as User & { phone?: string }).phone || ""}
                  placeholder="+91 98765 43210"
                />
              </label>
              <button className="button button-dark" type="submit">
                Save changes <Check size={15} />
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="dashboard-welcome">
              <div>
                <span className="eyebrow">
                  {customer
                    ? "YOUR BUILD, YOUR WAY"
                    : vendor
                      ? "A GOOD DAY TO BUILD BUSINESS"
                      : admin
                        ? "THE BIG PICTURE"
                        : "KEEPING THINGS MOVING"}
                </span>
                <h2>
                  {customer ? (
                    <>
                      A good build is
                      <br />
                      <em>taking shape.</em>
                    </>
                  ) : vendor ? (
                    <>
                      Let's make more
                      <br />
                      <em>good things happen.</em>
                    </>
                  ) : admin ? (
                    <>
                      Building trust,
                      <br />
                      <em>at every level.</em>
                    </>
                  ) : (
                    <>
                      Small details.
                      <br />
                      <em>Big difference.</em>
                    </>
                  )}
                </h2>
                <p>
                  {customer
                    ? "Find your next material, check on an order, or just see what feels right."
                    : vendor
                      ? "Here’s what’s happening with your store today."
                      : "A clear view of the marketplace, so every part works a little better."}
                </p>
                {customer ? (
                  <Link to="/marketplace" className="button button-dark">
                    Find materials <ArrowRight size={15} />
                  </Link>
                ) : (
                  <button
                    className="button button-dark"
                    onClick={() => notify("Dashboard synced with backend")}
                  >
                    Refresh view <ArrowRight size={15} />
                  </button>
                )}
              </div>
              <div className="dashboard-welcome-art">
                <img
                  src={
                    customer
                      ? "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80"
                      : "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
                  }
                  alt=""
                />
                <span className="dashboard-art-caption">
                  <Leaf size={15} /> Good work, in good hands.
                </span>
              </div>
            </div>
            <div className="stat-grid">
              {kpis.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div className="stat-card" key={stat.label}>
                    <div className="stat-icon">
                      <Icon size={17} />
                    </div>
                    <span>{stat.label}</span>
                    <b>{stat.value}</b>
                    <small>{stat.change}</small>
                  </div>
                );
              })}
            </div>
            <div className="dashboard-lower">
              <div className="chart-card">
                <div className="chart-heading">
                  <div>
                    <span className="eyebrow">THE LAST SEVEN DAYS</span>
                    <h3>
                      {customer ? "Your project journey" : "Orders at a glance"}
                    </h3>
                  </div>
                  <button onClick={() => notify("Showing the last 7 days")}>
                    This week <ChevronDown size={14} />
                  </button>
                </div>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={datasets}
                      margin={{ top: 8, right: 4, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="greenArea"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#46785b"
                            stopOpacity={0.19}
                          />
                          <stop
                            offset="100%"
                            stopColor="#46785b"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#e9e9df" vertical={false} />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#8a8b7e", fontSize: 11 }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#8a8b7e", fontSize: 10 }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: "1px solid #e8e7dd",
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={vendor ? "revenue" : "orders"}
                        stroke="#45765a"
                        strokeWidth={2.5}
                        fill="url(#greenArea)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="recent-card">
                <div className="chart-heading">
                  <div>
                    <span className="eyebrow">RECENT</span>
                    <h3>Orders</h3>
                  </div>
                  <button
                    onClick={() =>
                      navigate(
                        customer
                          ? "/dashboard/orders"
                          : role === "vendor"
                            ? "/vendor/dashboard/orders"
                            : "/admin/orders",
                      )
                    }
                  >
                    See all <ArrowRight size={13} />
                  </button>
                </div>
                {ordersData.slice(0, 3).map((order: any) => (
                  <div className="activity-item" key={order.id}>
                    <span>
                      <ShoppingBag size={16} />
                    </span>
                    <div>
                      <b>Order #{order.id}</b>
                      <small>
                        {order.status || "PLACED"} · ₹
                        {Number(
                          order.total ?? order.unitPrice ?? 0,
                        ).toLocaleString("en-IN")}
                      </small>
                    </div>
                    <ChevronRight size={14} />
                  </div>
                ))}
                {!ordersData.length && (
                  <div className="activity-item">
                    <span>
                      <Sparkles size={16} />
                    </span>
                    <div>
                      <b>No recent orders</b>
                      <small>Place an order to see activity here</small>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function EmptyState({
  title,
  copy,
  action,
  onClick,
}: {
  title: string;
  copy: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Package size={23} />
      </div>
      <h3>{title}</h3>
      <p>{copy}</p>
      <button className="button button-dark" onClick={onClick}>
        {action} <ArrowRight size={15} />
      </button>
    </div>
  );
}

function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="not-found">
      <span className="eyebrow">A SMALL DETOUR</span>
      <h1>
        Looks like this
        <br />
        <em>isn't the place.</em>
      </h1>
      <p>Let’s get you back to the good stuff.</p>
      <button className="button button-dark" onClick={() => navigate("/")}>
        Take me home <ArrowRight size={15} />
      </button>
    </div>
  );
}

function titleCase(value: string) {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}

export default App;
