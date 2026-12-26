import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ShoppingBag, Search, Menu, X, ArrowUpRight, CakeSlice, Sparkles, Send, Plus, Minus, Trash2, Instagram } from "lucide-react";
import { products } from "../data/products";
import { isSupabaseConfigured, submitOrder, submitCustomRequest, type Product } from "../lib/supabase";

type Cart = Record<string, number>;
const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n / 100);

export default function App() {
  const [cart, setCart] = useState<Cart>({});
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<"cart" | "wishlist" | null>(null);
  const [modal, setModal] = useState<"checkout" | "custom" | null>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastOrder, setLastOrder] = useState("");

  const visible = useMemo(() => products.filter(p =>
    (filter === "all" || p.category === filter) &&
    `${p.name} ${p.description}`.toLowerCase().includes(query.toLowerCase())
  ), [filter, query]);
  const cartItems = Object.entries(cart).filter(([, q]) => q > 0);
  const total = cartItems.reduce((sum, [id, q]) => sum + (products.find(p => p.id === id)?.price_paise || 0) * q, 0);
  const count = cartItems.reduce((sum, [, q]) => sum + q, 0);

  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(""), 2600); }
  function add(p: Product) { setCart(c => ({ ...c, [p.id]: (c[p.id] || 0) + 1 })); notify(`${p.name} added to your basket ♡`); }
  function change(id: string, delta: number) { setCart(c => { const next = { ...c, [id]: (c[id] || 0) + delta }; if (next[id] <= 0) delete next[id]; return next; }); }
  function toggleWish(id: string) { setWishlist(w => w.includes(id) ? w.filter(x => x !== id) : [...w, id]); }
  const closeAll = () => { setDrawer(null); setModal(null); };

  async function handleCheckout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cartItems.length) return;
    if (!isSupabaseConfigured) { notify("Connect Supabase in .env to submit real orders."); return; }
    const fd = new FormData(e.currentTarget);
    const payload = {
      items: cartItems.map(([id, quantity]) => ({ product_id: id, quantity })),
      customer: { name: fd.get("name"), phone: fd.get("phone") },
      delivery: { address_line1: fd.get("address"), area: fd.get("area"), city: "Hyderabad", state: "Telangana", pincode: fd.get("pincode"), requested_date: fd.get("date") },
      notes: fd.get("notes")
    };
    setBusy(true);
    try {
      const result = await submitOrder(payload);
      setLastOrder(result.order_number || result.order_id || "Submitted");
      setCart({}); setModal(null); setDrawer(null);
      notify(`Order submitted: ${result.order_number || "success"} — check Telegram.`);
    } catch (err) { notify(err instanceof Error ? err.message : "Order failed. Please try again."); }
    finally { setBusy(false); }
  }

  async function handleCustom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isSupabaseConfigured) { notify("Connect Supabase in .env to submit enquiries."); return; }
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    setBusy(true);
    try {
      const result = await submitCustomRequest(payload);
      setModal(null); notify(`Enquiry sent: ${result.request_number || "thank you"} — check Telegram.`);
    } catch (err) { notify(err instanceof Error ? err.message : "Enquiry failed. Please try again."); }
    finally { setBusy(false); }
  }

  return <div className="app">
    <div className="announcement">✿ HANDCRAFTED WITH LOVE IN HYDERABAD ✿ ORDERS OPEN FOR THIS WEEK</div>
    <header className="header">
      <a className="logo" href="#"><span>TheWhisk</span><i>charm</i><span>Cake</span><small>THE LITTLE CELEBRATION STUDIO</small></a>
      <nav className={mobileMenu ? "nav show" : "nav"}>
        <a href="#shop" onClick={() => setMobileMenu(false)}>Shop cakes</a><a href="#inspiration" onClick={() => setMobileMenu(false)}>Inspiration</a><a href="#custom" onClick={() => setMobileMenu(false)}>Custom cakes</a><a href="#story" onClick={() => setMobileMenu(false)}>Our story</a>
      </nav>
      <div className="actions">
        <label className="search"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search cakes" /></label>
        <button className="iconButton" aria-label="Wishlist" onClick={() => setDrawer("wishlist")}><Heart /><b>{wishlist.length}</b></button>
        <button className="iconButton" aria-label="Cart" onClick={() => setDrawer("cart")}><ShoppingBag /><b>{count}</b></button>
        <button className="menuButton" onClick={() => setMobileMenu(v => !v)} aria-label="Menu"><Menu /></button>
      </div>
    </header>

    <main>
      <section className="hero">
        <div className="sticker">BAKED<br />WITH<br />♡</div>
        <motion.div className="heroCopy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }}>
          <div className="eyebrow"><Sparkles size={15} /> LITTLE CAKES, BIG FEELINGS</div>
          <h1>A little <em>whimsy.</em><br />A lot of <span>buttercream.</span></h1>
          <p>Handcrafted cakes for birthdays, love stories and all the lovely little things worth celebrating.</p>
          <div className="heroLinks"><a className="button dark" href="#shop">Find your cake <ArrowUpRight size={17} /></a><a className="underLink" href="#custom">Dream up a custom cake →</a></div>
          <div className="heroFoot">✿ Made fresh to order <span>✿ Hyderabad delivery</span></div>
        </motion.div>
        <motion.div className="heroArt" initial={{ opacity: 0, scale: .94, rotate: 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: .9, delay: .15 }}>
          <img src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=85" alt="Celebration cake" />
          <div className="photoLabel">A SWEET LITTLE<br />MASTERPIECE ♡</div><div className="flower">✿</div><div className="scribble">made with<br />extra love</div>
        </motion.div>
      </section>

      <div className="ticker"><div>FRESHLY BAKED　✿　MADE FOR YOUR MOMENTS　✿　LOTS OF BUTTERCREAM　✿　DELIVERED WITH LOVE　✿　FRESHLY BAKED　✿　</div></div>

      <section className="section shop" id="shop">
        <div className="sectionHead"><div><div className="eyebrow">THE CROWD PLEASERS</div><h2>Pick your <em>happy.</em></h2></div><span>01 / BESTSELLERS</span></div>
        <div className="filters">{[["all", "All the cakes"], ["floral", "Floral & pretty"], ["chocolate", "Chocolate"]].map(([key, label]) => <button key={key} className={filter === key ? "filter active" : "filter"} onClick={() => setFilter(key)}>{label}</button>)}</div>
        <div className="productGrid">
          {visible.map((p, i) => <motion.article className="product" key={p.id} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }}>
            <div className="productImage"><img src={p.image_url} alt={p.name} />{p.tag && <span className="tag">{p.tag}</span>}
              <button className={wishlist.includes(p.id) ? "heart saved" : "heart"} onClick={() => toggleWish(p.id)} aria-label="Toggle wishlist"><Heart fill={wishlist.includes(p.id) ? "currentColor" : "none"} /></button>
              <button className="quickAdd" onClick={() => add(p)}>Add to bag +</button>
            </div>
            <div className="productInfo"><div><h3>{p.name}</h3><p>{p.description}</p></div><strong>{money(p.price_paise)}</strong></div>
          </motion.article>)}
        </div>
        {!visible.length && <p className="empty">No cakes match that search. Try another flavour.</p>}
        <p className="fine">Sample products and prices. Replace with the bakery's approved menu before launch.</p>
      </section>

      <section className="customSection section" id="custom">
        <div className="customPhoto"><img src="https://images.unsplash.com/photo-1535141192574-5d4897c12636?auto=format&fit=crop&w=900&q=85" alt="Decorated custom cake" /><span>MADE<br />JUST<br />FOR YOU</span></div>
        <div className="customCopy"><div className="eyebrow">YOUR IDEA, OUR ICING</div><h2>Got a cake<br /><em>daydream?</em></h2><p>Tell us the colours, the flavours, the little details. We'll turn your Pinterest board into something deliciously real.</p><button className="button red" onClick={() => setModal("custom")}>Build your cake <Sparkles size={16} /></button><small>Custom designs are confirmed by our baker before payment.</small></div>
      </section>

      <section className="section inspiration" id="inspiration">
        <div className="sectionHead"><div><div className="eyebrow">A PINTEREST MOODBOARD, BUT EDIBLE</div><h2>Sweet <em>inspo.</em></h2></div><span>SAVE A LITTLE MAGIC</span></div>
        <div className="masonry">
          {[
            ["https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=800&q=85", "the birthday girl"],
            ["https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=85", "little sweet things"],
            ["https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=800&q=85", "the pretty details"],
            ["https://images.unsplash.com/photo-1571115177098-24ec42ed204d?auto=format&fit=crop&w=800&q=85", "cupcake crush"],
            ["https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=800&q=85", "one more slice"]
          ].map(([src, caption]) => <motion.figure key={caption} whileHover={{ y: -5, rotate: -.5 }}><img src={src} alt={caption} loading="lazy" /><figcaption>{caption} <span>♡</span></figcaption></motion.figure>)}
        </div>
      </section>
      <section className="story section" id="story"><div className="flowerBig">❀</div><div className="eyebrow">A NOTE FROM OUR LITTLE KITCHEN</div><h2>Not just cake.<br /><em>A little love, layered.</em></h2><p>We believe the best celebrations are personal. Every cake is made in small batches, with thoughtful details and a generous amount of heart.</p><span>With love, your baker ♡</span></section>
    </main>
    <footer className="footer"><div className="footerLogo">The Whisk <i>Charm</i> Cake</div><div><b>LET'S MAKE SOMETHING SWEET</b><p>Hyderabad, Telangana</p><p>Instagram · Telegram · hello@thewhiskcharm.in</p></div><div><b>GOOD TO KNOW</b><p>Made to order · 48-hour notice recommended</p><p>Delivery availability confirmed by the bakery</p></div><small>© 2026 The Whisk Charm CAKE · PROTOTYPE</small></footer>

    <AnimatePresence>
      {drawer && <><motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(null)} />
        <motion.aside className="drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}>
          <div className="drawerHead"><div><div className="eyebrow">{drawer === "cart" ? "YOUR LITTLE BASKET" : "YOUR LOVE LIST"}</div><h2>{drawer === "cart" ? "Sweet picks ♡" : "Saved sweets ♡"}</h2></div><button className="close" onClick={() => setDrawer(null)}><X /></button></div>
          <div className="drawerBody">
            {drawer === "cart" ? cartItems.length ? cartItems.map(([id, q]) => { const p = products.find(x => x.id === id)!; return <div className="cartRow" key={id}><img src={p.image_url} /><div><b>{p.name}</b><small>{money(p.price_paise)}</small><div className="qty"><button onClick={() => change(id, -1)}><Minus size={13} /></button>{q}<button onClick={() => change(id, 1)}><Plus size={13} /></button></div></div><button className="remove" onClick={() => change(id, -q)}><Trash2 size={16} /></button></div> }) : <p className="empty">Your basket is waiting for something lovely ♡</p>
              : wishlist.length ? wishlist.map(id => { const p = products.find(x => x.id === id)!; return <div className="cartRow" key={id}><img src={p.image_url} /><div><b>{p.name}</b><small>{money(p.price_paise)}</small><button className="miniLink" onClick={() => add(p)}>Add to bag +</button></div><button className="remove" onClick={() => toggleWish(id)}><Trash2 size={16} /></button></div> }) : <p className="empty">Nothing saved just yet. Tap a heart on a cake you love.</p>}
          </div>
          {drawer === "cart" && <div className="drawerBottom"><div className="subtotal"><span>Subtotal</span><b>{money(total)}</b></div><p>Delivery fee and availability are confirmed by the bakery.</p><button className="button dark full" disabled={!count} onClick={() => { setDrawer(null); setModal("checkout") }}>Continue to order →</button></div>}
        </motion.aside></>}
      {modal && <motion.div className="modalScrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeAll}>
        <motion.div className="modal" initial={{ y: 25, scale: .98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 15 }} onClick={e => e.stopPropagation()}>
          <button className="close modalClose" onClick={closeAll}><X /></button>
          <div className="eyebrow">{modal === "checkout" ? "ONE MORE LITTLE THING" : "LET'S MAKE A CAKE DAYDREAM"}</div>
          <h2>{modal === "checkout" ? "Your cake order." : <>Your custom <em>creation.</em></>}</h2>
          {modal === "checkout" ? <>
            <p className="modalIntro">Your order will be sent to the bakery for review. This prototype does not collect payment.</p>
            <form onSubmit={handleCheckout}>
              <div className="formGrid"><label>Your name<input name="name" required placeholder="Your name" /></label><label>Phone number<input name="phone" required type="tel" pattern="[0-9+ -]{8,15}" placeholder="+91 9XXXXXXXXX" /></label><label className="wide">Delivery address<input name="address" required placeholder="House / street / building" /></label><label>Area<input name="area" required placeholder="Locality" /></label><label>PIN code<input name="pincode" required pattern="[0-9]{6}" placeholder="6-digit PIN" /></label><label>Requested date<input name="date" type="date" required min={new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)} /></label><label className="wide">Order notes<textarea name="notes" rows={2} placeholder="Cake message, delivery notes…" /></label></div>
              <button className="button red full" disabled={busy}>{busy ? "Submitting…" : "Place order request · " + money(total)}</button>
            </form>
          </> : <>
            <p className="modalIntro">Share the details. The baker will review your idea and confirm the quote.</p>
            <form onSubmit={handleCustom}>
              <div className="formGrid"><label>Your name<input name="name" required /></label><label>Phone number<input name="phone" required type="tel" pattern="[0-9+ -]{8,15}" /></label><label>Occasion<select name="occasion" required><option value="">Choose</option><option>Birthday</option><option>Anniversary</option><option>Wedding</option><option>Baby shower</option><option>Other</option></select></label><label>Servings<select name="servings"><option>4–6</option><option>8–10</option><option>15–20</option><option>Not sure</option></select></label><label>Flavour<select name="flavour"><option>Vanilla</option><option>Chocolate</option><option>Red velvet</option><option>Butterscotch</option><option>Help me decide</option></select></label><label>Needed by<input name="requested_date" type="date" required min={new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)} /></label><label className="wide">Design details<textarea name="design_notes" rows={3} required placeholder="Pink vintage heart cake with cherries…" /></label><label className="wide">Reference image URL (optional)<input name="reference_image_url" type="url" placeholder="Paste a Pinterest image link" /></label></div>
              <button className="button red full" disabled={busy}>{busy ? "Sending…" : "Send cake enquiry ↗"}</button>
            </form>
          </>}
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    <AnimatePresence>{toast && <motion.div className="toast" initial={{ y: 25, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 15, opacity: 0 }}>{toast}</motion.div>}</AnimatePresence>
  </div>;
}