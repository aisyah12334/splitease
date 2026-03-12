import { useState, useRef } from "react";

interface BillItem {
  id: string;
  name: string;
  price: number;
  assignedTo: string[];
}

interface Person {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

interface HistoryEntry {
  id: string;
  date: string;
  title: string;
  total: number;
  people: Person[];
  items: BillItem[];
  tax: number;
  discount: number;
  splits: Record<string, number>;
}

const COLORS = ["#FF6B6B","#FFD93D","#6BCB77","#4D96FF","#FF6BF5","#FF9A3C","#00D4AA","#A855F7"];
const EMOJIS = ["🐼","🦊","🐸","🦋","🐙","🦄","🐬","🦁"];
const uid = () => Math.random().toString(36).slice(2, 9);
const formatRp = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export default function App() {
  const [tab, setTab] = useState<"split"|"history">("split");
  const [step, setStep] = useState<"items"|"people"|"assign"|"result">("items");
  const [billTitle, setBillTitle] = useState("My Bill ✨");
  const [items, setItems] = useState<BillItem[]>([
    { id: uid(), name: "Nasi Goreng", price: 45000, assignedTo: [] },
    { id: uid(), name: "Es Teh", price: 12000, assignedTo: [] },
  ]);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [newPerson, setNewPerson] = useState("");
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [scanMode, setScanMode] = useState(false);
  const [scanText, setScanText] = useState("");
  const [editId, setEditId] = useState<string|null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");

  const subtotal = items.reduce((s, i) => s + i.price, 0);
  const taxAmt = (subtotal * tax) / 100;
  const discAmt = (subtotal * discount) / 100;
  const total = subtotal + taxAmt - discAmt;

  const splits = (() => {
    const r: Record<string, number> = {};
    people.forEach(p => r[p.id] = 0);
    items.forEach(item => {
      if (!item.assignedTo.length) return;
      const share = item.price / item.assignedTo.length;
      item.assignedTo.forEach(pid => { r[pid] = (r[pid] || 0) + share; });
    });
    const base = Object.values(r).reduce((a, b) => a + b, 0);
    if (base > 0) {
      const adj = (taxAmt - discAmt) / base;
      people.forEach(p => { r[p.id] = r[p.id] * (1 + adj); });
    }
    return r;
  })();

  const addItem = () => {
    if (!newName.trim() || !newPrice) return;
    setItems(p => [...p, { id: uid(), name: newName.trim(), price: parseFloat(newPrice), assignedTo: [] }]);
    setNewName(""); setNewPrice("");
  };

  const addPerson = () => {
    if (!newPerson.trim()) return;
    const i = people.length % COLORS.length;
    setPeople(p => [...p, { id: uid(), name: newPerson.trim(), emoji: EMOJIS[i], color: COLORS[i] }]);
    setNewPerson("");
  };

  const toggleAssign = (itemId: string, pid: string) => {
    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      const has = item.assignedTo.includes(pid);
      return { ...item, assignedTo: has ? item.assignedTo.filter(x => x !== pid) : [...item.assignedTo, pid] };
    }));
  };

  const parseScan = () => {
    const lines = scanText.split("\n").filter(l => l.trim());
    const parsed: BillItem[] = [];
    lines.forEach(line => {
      const m = line.match(/(.+?)\s+[\$Rp]*\s*([\d.,]+)/i);
      if (m) {
        const price = parseFloat(m[2].replace(/,/g, ""));
        if (!isNaN(price) && price > 0)
          parsed.push({ id: uid(), name: m[1].trim(), price, assignedTo: [] });
      }
    });
    if (parsed.length > 0) { setItems(p => [...p, ...parsed]); setScanMode(false); setScanText(""); }
  };

  const saveHistory = () => {
    setHistory(h => [{
      id: uid(),
      date: new Date().toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric" }),
      title: billTitle, total, people: [...people], items: [...items], tax, discount, splits: {...splits}
    }, ...h]);
    setTab("history");
  };

  const shareWA = () => {
    let msg = `🧾 *${billTitle}*\n\n`;
    people.forEach(p => {
      const mine = items.filter(i => i.assignedTo.includes(p.id));
      msg += `${p.emoji} *${p.name}*\n`;
      mine.forEach(i => msg += `  • ${i.name}: ${formatRp(i.price / i.assignedTo.length)}\n`);
      msg += `  💰 *Total: ${formatRp(splits[p.id] || 0)}*\n\n`;
    });
    msg += `💳 *GRAND TOTAL: ${formatRp(total)}*\n_Split pakai SplitEase ✨_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const reset = () => { setItems([]); setPeople([]); setTax(0); setDiscount(0); setBillTitle("My Bill ✨"); setStep("items"); };

  const STEPS = ["items","people","assign","result"] as const;

  // ── Styles ──
  const s = {
    root: {
      minHeight: "100vh",
      background: "#0D0D0D",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      color: "#fff",
      overflowX: "hidden" as const,
    },
    wrap: {
      maxWidth: 480,
      width: "100%",
      margin: "0 auto",
      paddingBottom: 100,
      position: "relative" as const,
      zIndex: 1,
    },
    card: {
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 20,
      padding: 16,
    },
    input: {
      background: "rgba(255,255,255,0.07)",
      border: "1.5px solid rgba(255,255,255,0.12)",
      borderRadius: 14,
      color: "#fff",
      fontFamily: "inherit",
      fontSize: 15,
      padding: "12px 16px",
      outline: "none",
      width: "100%",
    },
    btn: (bg: string, color = "#fff") => ({
      border: "none",
      cursor: "pointer",
      fontFamily: "inherit",
      fontWeight: 700,
      borderRadius: 999,
      padding: "12px 20px",
      fontSize: 14,
      background: bg,
      color,
      width: "100%",
      transition: "all 0.2s",
    }),
  };

  return (
    <div style={s.root}>
      {/* Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { width: 100%; overflow-x: hidden; }
        input::placeholder { color: rgba(255,255,255,0.3); }
        input:focus { border-color: #FF6BF5 !important; }
        button:hover { filter: brightness(1.1); transform: translateY(-1px); }
        button:active { transform: translateY(0); }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        .fu { animation: fadeUp 0.35s ease forwards; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #FF6B6B; border-radius: 4px; }
      `}</style>

      {/* BG Orbs */}
      <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0 }}>
        <div style={{ position:"absolute", top:-100, right:-80, width:400, height:400, borderRadius:"50%", background:"radial-gradient(circle, rgba(255,107,107,0.18) 0%, transparent 70%)" }}/>
        <div style={{ position:"absolute", bottom:-80, left:-100, width:350, height:350, borderRadius:"50%", background:"radial-gradient(circle, rgba(77,150,255,0.12) 0%, transparent 70%)" }}/>
        <div style={{ position:"absolute", top:"45%", left:"35%", width:280, height:280, borderRadius:"50%", background:"radial-gradient(circle, rgba(255,107,245,0.08) 0%, transparent 70%)" }}/>
      </div>

      <div style={s.wrap}>
        {/* ── Header ── */}
        <div style={{ padding:"28px 20px 0", textAlign:"center" }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(255,107,107,0.15)", border:"1px solid rgba(255,107,107,0.3)", borderRadius:999, padding:"5px 14px", marginBottom:12 }}>
            <span style={{ fontSize:12, fontWeight:700, color:"#FF6B6B", letterSpacing:"0.1em" }}>✨ SPLIT BILL APP</span>
          </div>
          <h1 style={{ fontSize:"clamp(28px, 8vw, 36px)", fontWeight:900, background:"linear-gradient(135deg,#FF6B6B,#FF6BF5,#4D96FF)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", marginBottom:4 }}>
            SplitEase 💸
          </h1>
          <p style={{ fontSize:13, color:"rgba(255,255,255,0.45)", fontWeight:500 }}>
            bayar bareng, gak ribet lagi bestie!
          </p>
        </div>

        {/* ── Tabs ── */}
        <div style={{ display:"flex", gap:8, padding:"16px 20px 0" }}>
          {(["split","history"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              ...s.btn(tab===t ? "linear-gradient(135deg,#FF6B6B,#FF6BF5)" : "rgba(255,255,255,0.07)", tab===t ? "#fff" : "rgba(255,255,255,0.5)"),
              flex:1, border: tab===t ? "none" : "1px solid rgba(255,255,255,0.1)",
            }}>
              {t === "split" ? "🧾 Split Bill" : "⏱ History"}
            </button>
          ))}
        </div>

        {/* ══ HISTORY TAB ══ */}
        {tab === "history" && (
          <div style={{ padding:"20px" }} className="fu">
            <h2 style={{ fontWeight:800, fontSize:20, marginBottom:16 }}>Riwayat Split 📚</h2>
            {history.length === 0 ? (
              <div style={{ ...s.card, textAlign:"center", padding:40 }}>
                <div style={{ fontSize:48, marginBottom:12 }}>🕸️</div>
                <p style={{ color:"rgba(255,255,255,0.4)", fontSize:14, marginBottom:16 }}>Belum ada riwayat nih bestie</p>
                <button onClick={() => setTab("split")} style={{ ...s.btn("linear-gradient(135deg,#FF6B6B,#FF6BF5)"), width:"auto", padding:"10px 28px" }}>
                  Mulai Split!
                </button>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {history.map(h => (
                  <div key={h.id} style={s.card}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                      <div>
                        <div style={{ fontWeight:800, fontSize:16 }}>{h.title}</div>
                        <div style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginTop:2 }}>{h.date}</div>
                      </div>
                      <div style={{ background:"rgba(255,107,107,0.15)", border:"1px solid rgba(255,107,107,0.3)", borderRadius:999, padding:"4px 12px", fontSize:13, fontWeight:700, color:"#FF6B6B" }}>
                        {formatRp(h.total)}
                      </div>
                    </div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                      {h.people.map(p => (
                        <span key={p.id} style={{ background:`${p.color}22`, border:`1px solid ${p.color}44`, borderRadius:999, padding:"3px 10px", fontSize:11, fontWeight:600, color:p.color }}>
                          {p.emoji} {p.name}: {formatRp(h.splits[p.id]||0)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══ SPLIT TAB ══ */}
        {tab === "split" && (
          <div style={{ padding:"16px 20px 0" }} className="fu">
            {/* Bill Title */}
            <input style={{ ...s.input, fontSize:18, fontWeight:700, textAlign:"center", marginBottom:14 }}
              value={billTitle} onChange={e => setBillTitle(e.target.value)} placeholder="Nama tagihan..." />

            {/* Step Bar */}
            <div style={{ display:"flex", alignItems:"center", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"12px 16px", marginBottom:18, gap:4 }}>
              {STEPS.map((st, i) => {
                const active = STEPS.indexOf(step) >= i;
                const labels = ["ITEMS","ORANG","ASSIGN","HASIL"];
                return (
                  <div key={st} style={{ display:"flex", alignItems:"center", flex:1 }}>
                    <div onClick={() => setStep(st)} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, cursor:"pointer", flex:1 }}>
                      <div style={{ width:28, height:28, borderRadius:"50%", background:active?"linear-gradient(135deg,#FF6B6B,#FF6BF5)":"rgba(255,255,255,0.08)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:800, color:active?"#fff":"rgba(255,255,255,0.3)", transition:"all 0.3s" }}>
                        {i+1}
                      </div>
                      <span style={{ fontSize:"clamp(8px, 2vw, 10px)", color:active?"#fff":"rgba(255,255,255,0.3)", fontWeight:700, letterSpacing:"0.05em" }}>{labels[i]}</span>
                    </div>
                    {i < 3 && <div style={{ width:16, height:2, background:active&&STEPS.indexOf(step)>i?"rgba(255,107,107,0.5)":"rgba(255,255,255,0.08)", borderRadius:999, flexShrink:0 }}/>}
                  </div>
                );
              })}
            </div>

            {/* ── STEP ITEMS ── */}
            {step === "items" && (
              <div className="fu">
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                  <h2 style={{ fontWeight:800, fontSize:18 }}>Item Pesanan 🍜</h2>
                  <button onClick={() => setScanMode(m=>!m)} style={{ border:`1px solid ${scanMode?"rgba(255,107,107,0.4)":"rgba(255,255,255,0.15)"}`, background:scanMode?"rgba(255,107,107,0.15)":"rgba(255,255,255,0.06)", color:scanMode?"#FF6B6B":"rgba(255,255,255,0.7)", borderRadius:999, padding:"6px 14px", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
                    📷 Scan Struk
                  </button>
                </div>

                {scanMode && (
                  <div style={{ ...s.card, marginBottom:14 }}>
                    <p style={{ fontSize:12, color:"rgba(255,255,255,0.5)", marginBottom:8 }}>Paste teks OCR struk (Nama Harga per baris):</p>
                    <textarea style={{ ...s.input, resize:"vertical", minHeight:90, lineHeight:1.6 } as any}
                      placeholder={"Nasi Goreng 45000\nEs Teh 12000"} value={scanText} onChange={e => setScanText(e.target.value)} />
                    <div style={{ display:"flex", gap:8, marginTop:10 }}>
                      <button onClick={parseScan} style={{ ...s.btn("linear-gradient(135deg,#6BCB77,#00D4AA)"), flex:1 }}>✅ Parse Items</button>
                      <button onClick={() => setScanMode(false)} style={{ ...s.btn("rgba(255,255,255,0.08)", "rgba(255,255,255,0.6)"), flex:"none", width:"auto", padding:"12px 16px", border:"1px solid rgba(255,255,255,0.1)" }}>Batal</button>
                    </div>
                  </div>
                )}

                {/* Item List */}
                <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:12 }}>
                  {items.map(item => (
                    <div key={item.id} style={{ ...s.card, display:"flex", alignItems:"center", gap:10, padding:"12px 14px" }}>
                      {editId === item.id ? (
                        <>
                          <input autoFocus style={{ ...s.input, flex:2, padding:"6px 10px", fontSize:14 }}
                            value={editName} onChange={e => setEditName(e.target.value)} />
                          <input style={{ ...s.input, flex:1, padding:"6px 10px", fontSize:14 }} type="number"
                            value={editPrice} onChange={e => setEditPrice(e.target.value)} />
                          <button onClick={() => {
                            setItems(prev => prev.map(i => i.id===item.id ? {...i, name:editName, price:parseFloat(editPrice)||i.price} : i));
                            setEditId(null);
                          }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, padding:4 }}>✅</button>
                        </>
                      ) : (
                        <>
                          <span style={{ flex:1, fontWeight:600, fontSize:15 }}>{item.name}</span>
                          <span style={{ fontWeight:700, color:"#FFD93D", fontSize:14, whiteSpace:"nowrap" }}>{formatRp(item.price)}</span>
                          <button onClick={() => { setEditId(item.id); setEditName(item.name); setEditPrice(String(item.price)); }}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:16, padding:4 }}>✏️</button>
                          <button onClick={() => setItems(p => p.filter(i => i.id !== item.id))}
                            style={{ background:"none", border:"none", cursor:"pointer", fontSize:16, padding:4 }}>🗑️</button>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Item */}
                <div style={{ ...s.card, marginBottom:14 }}>
                  <p style={{ fontSize:11, fontWeight:700, color:"rgba(255,255,255,0.35)", marginBottom:8, letterSpacing:"0.08em" }}>TAMBAH ITEM</p>
                  <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                    <input style={{ ...s.input, flex:2 }} placeholder="Nama item..." value={newName}
                      onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key==="Enter" && addItem()} />
                    <input style={{ ...s.input, flex:1 }} type="number" placeholder="Harga" value={newPrice}
                      onChange={e => setNewPrice(e.target.value)} onKeyDown={e => e.key==="Enter" && addItem()} />
                  </div>
                  <button onClick={addItem} style={s.btn("linear-gradient(135deg,#4D96FF,#A855F7)")}>+ Tambah Item</button>
                </div>

                {/* Tax & Discount */}
                <div style={{ ...s.card, marginBottom:14 }}>
                  <p style={{ fontSize:11, fontWeight:700, color:"rgba(255,255,255,0.35)", marginBottom:10, letterSpacing:"0.08em" }}>PAJAK & DISKON</p>
                  <div style={{ display:"flex", gap:12, marginBottom:12 }}>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:12, color:"rgba(255,255,255,0.5)", display:"block", marginBottom:6 }}>📊 Pajak (%)</label>
                      <input style={s.input} type="number" placeholder="0" value={tax||""} onChange={e => setTax(parseFloat(e.target.value)||0)} />
                    </div>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:12, color:"rgba(255,255,255,0.5)", display:"block", marginBottom:6 }}>🎉 Diskon (%)</label>
                      <input style={s.input} type="number" placeholder="0" value={discount||""} onChange={e => setDiscount(parseFloat(e.target.value)||0)} />
                    </div>
                  </div>
                  <div style={{ background:"rgba(255,215,61,0.06)", border:"1px solid rgba(255,215,61,0.15)", borderRadius:12, padding:"10px 14px" }}>
                    {[["Subtotal", formatRp(subtotal), "#fff"],
                      tax>0 ? [`Pajak (${tax}%)`, `+${formatRp(taxAmt)}`, "rgba(255,255,255,0.6)"] : null,
                      discount>0 ? [`Diskon (${discount}%)`, `-${formatRp(discAmt)}`, "#6BCB77"] : null,
                    ].filter(Boolean).map((row:any, i, arr) => (
                      <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:row[2], marginBottom: i<arr.length-1?6:0 }}>
                        <span>{row[0]}</span><span>{row[1]}</span>
                      </div>
                    ))}
                    <div style={{ display:"flex", justifyContent:"space-between", fontWeight:800, fontSize:17, borderTop:"1px solid rgba(255,255,255,0.1)", paddingTop:8, marginTop:8, color:"#FFD93D" }}>
                      <span>Total</span><span>{formatRp(total)}</span>
                    </div>
                  </div>
                </div>

                <button onClick={() => setStep("people")} disabled={items.length===0}
                  style={s.btn(items.length>0?"linear-gradient(135deg,#FF6B6B,#FF6BF5)":"rgba(255,255,255,0.08)", items.length>0?"#fff":"rgba(255,255,255,0.3)")}>
                  Lanjut → Tambah Orang 👥
                </button>
              </div>
            )}

            {/* ── STEP PEOPLE ── */}
            {step === "people" && (
              <div className="fu">
                <h2 style={{ fontWeight:800, fontSize:18, marginBottom:14 }}>Siapa Aja? 👥</h2>
                <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:12 }}>
                  {people.map(p => (
                    <div key={p.id} style={{ ...s.card, display:"flex", alignItems:"center", gap:12, borderColor:`${p.color}44` }}>
                      <div style={{ width:40, height:40, borderRadius:"50%", background:`${p.color}22`, border:`2px solid ${p.color}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>
                        {p.emoji}
                      </div>
                      <span style={{ flex:1, fontWeight:700, fontSize:15 }}>{p.name}</span>
                      <button onClick={() => { setPeople(pr=>pr.filter(x=>x.id!==p.id)); setItems(pr=>pr.map(i=>({...i,assignedTo:i.assignedTo.filter(x=>x!==p.id)}))); }}
                        style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, padding:4 }}>🗑️</button>
                    </div>
                  ))}
                </div>
                <div style={{ ...s.card, display:"flex", gap:8, marginBottom:14 }}>
                  <input style={{ ...s.input, flex:1 }} placeholder="Nama teman..." value={newPerson}
                    onChange={e => setNewPerson(e.target.value)} onKeyDown={e => e.key==="Enter"&&addPerson()} />
                  <button onClick={addPerson} style={{ ...s.btn("linear-gradient(135deg,#FF6B6B,#FF6BF5)"), width:48, padding:0, flexShrink:0, fontSize:22 }}>+</button>
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={() => setStep("items")} style={{ ...s.btn("rgba(255,255,255,0.08)", "rgba(255,255,255,0.7)"), flex:1, border:"1px solid rgba(255,255,255,0.1)" }}>← Balik</button>
                  <button onClick={() => setStep("assign")} disabled={people.length<2}
                    style={{ ...s.btn(people.length>=2?"linear-gradient(135deg,#FF6B6B,#FF6BF5)":"rgba(255,255,255,0.08)", people.length>=2?"#fff":"rgba(255,255,255,0.3)"), flex:2 }}>
                    Lanjut → Assign Items 🍽️
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP ASSIGN ── */}
            {step === "assign" && (
              <div className="fu">
                <h2 style={{ fontWeight:800, fontSize:18, marginBottom:4 }}>Siapa Makan Apa? 🍽️</h2>
                <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)", marginBottom:14 }}>Tap nama orang di tiap item</p>
                <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:14 }}>
                  {items.map(item => (
                    <div key={item.id} style={s.card}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                        <div>
                          <div style={{ fontWeight:700, fontSize:15 }}>{item.name}</div>
                          <div style={{ fontSize:12, color:"#FFD93D", fontWeight:600 }}>{formatRp(item.price)}</div>
                        </div>
                        <button onClick={() => setItems(p=>p.map(i=>i.id===item.id?{...i,assignedTo:people.map(x=>x.id)}:i))}
                          style={{ background:"rgba(77,150,255,0.15)", color:"#4D96FF", border:"1px solid rgba(77,150,255,0.3)", borderRadius:999, padding:"5px 12px", fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
                          Semua
                        </button>
                      </div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                        {people.map(p => {
                          const on = item.assignedTo.includes(p.id);
                          return (
                            <button key={p.id} onClick={() => toggleAssign(item.id, p.id)}
                              style={{ background:on?`${p.color}22`:"transparent", border:`2px solid ${on?p.color:"rgba(255,255,255,0.15)"}`, color:on?p.color:"rgba(255,255,255,0.5)", borderRadius:999, padding:"5px 12px", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }}>
                              {p.emoji} {p.name}{on&&item.assignedTo.length>1?` /${item.assignedTo.length}`:""}
                            </button>
                          );
                        })}
                      </div>
                      {item.assignedTo.length===0 && <p style={{ fontSize:11, color:"rgba(255,107,107,0.7)", marginTop:8 }}>⚠️ Belum di-assign</p>}
                    </div>
                  ))}
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={() => setStep("people")} style={{ ...s.btn("rgba(255,255,255,0.08)", "rgba(255,255,255,0.7)"), flex:1, border:"1px solid rgba(255,255,255,0.1)" }}>← Balik</button>
                  <button onClick={() => setStep("result")} style={{ ...s.btn("linear-gradient(135deg,#FF6B6B,#FF6BF5)"), flex:2 }}>Lihat Hasil 🎉</button>
                </div>
              </div>
            )}

            {/* ── STEP RESULT ── */}
            {step === "result" && (
              <div className="fu">
                <h2 style={{ fontWeight:800, fontSize:18, marginBottom:4 }}>Hasil Split 💸</h2>
                <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)", marginBottom:14 }}>Ini yang harus dibayar masing-masing!</p>

                <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:14 }}>
                  {people.map(p => {
                    const mine = items.filter(i => i.assignedTo.includes(p.id));
                    const amt = splits[p.id]||0;
                    const pct = total>0?(amt/total)*100:0;
                    return (
                      <div key={p.id} style={{ ...s.card, borderColor:`${p.color}44`, borderWidth:1.5 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:10 }}>
                          <div style={{ width:44, height:44, borderRadius:"50%", background:`${p.color}22`, border:`2px solid ${p.color}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, flexShrink:0 }}>
                            {p.emoji}
                          </div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontWeight:800, fontSize:16 }}>{p.name}</div>
                            <div style={{ width:"100%", height:4, background:"rgba(255,255,255,0.08)", borderRadius:999, marginTop:4 }}>
                              <div style={{ width:`${pct}%`, height:"100%", background:`linear-gradient(90deg,${p.color},${p.color}88)`, borderRadius:999, transition:"width 0.6s ease" }}/>
                            </div>
                          </div>
                          <div style={{ textAlign:"right", flexShrink:0 }}>
                            <div style={{ fontWeight:800, fontSize:"clamp(14px,4vw,18px)", color:p.color }}>{formatRp(amt)}</div>
                            <div style={{ fontSize:10, color:"rgba(255,255,255,0.4)" }}>{pct.toFixed(0)}%</div>
                          </div>
                        </div>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                          {mine.map(item => (
                            <span key={item.id} style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:999, padding:"3px 10px", fontSize:11, color:"rgba(255,255,255,0.6)" }}>
                              {item.name}{item.assignedTo.length>1?` ÷${item.assignedTo.length}`:""}
                            </span>
                          ))}
                          {mine.length===0&&<span style={{ fontSize:11, color:"rgba(255,255,255,0.3)" }}>Tidak ada item</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Total Summary */}
                <div style={{ ...s.card, background:"linear-gradient(135deg,rgba(255,107,107,0.1),rgba(255,107,245,0.1))", borderColor:"rgba(255,107,107,0.2)", marginBottom:14 }}>
                  {tax>0&&<div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"rgba(255,255,255,0.5)", marginBottom:6 }}><span>Pajak ({tax}%)</span><span>+{formatRp(taxAmt)}</span></div>}
                  {discount>0&&<div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"#6BCB77", marginBottom:6 }}><span>Diskon ({discount}%)</span><span>-{formatRp(discAmt)}</span></div>}
                  <div style={{ display:"flex", justifyContent:"space-between", fontWeight:900, fontSize:20, borderTop:tax>0||discount>0?"1px solid rgba(255,255,255,0.1)":"none", paddingTop:tax>0||discount>0?10:0 }}>
                    <span style={{ background:"linear-gradient(135deg,#FF6B6B,#FF6BF5)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>TOTAL</span>
                    <span style={{ color:"#FFD93D" }}>{formatRp(total)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  <button onClick={shareWA} style={{ ...s.btn("linear-gradient(135deg,#25D366,#128C7E)"), display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                    Share ke WhatsApp 🚀
                  </button>
                  <button onClick={saveHistory} style={{ ...s.btn("rgba(255,255,255,0.08)", "rgba(255,255,255,0.8)"), border:"1px solid rgba(255,255,255,0.15)" }}>💾 Simpan ke History</button>
                  <button onClick={() => setStep("assign")} style={{ ...s.btn("rgba(255,255,255,0.05)", "rgba(255,255,255,0.5)"), border:"1px solid rgba(255,255,255,0.08)" }}>← Edit Assign</button>
                  <button onClick={reset} style={{ ...s.btn("rgba(255,107,107,0.1)", "rgba(255,107,107,0.8)"), border:"1px solid rgba(255,107,107,0.2)" }}>🔄 Reset & Mulai Baru</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating Bar */}
        {tab==="split" && step!=="result" && items.length>0 && (
          <div style={{ position:"fixed", bottom:20, left:"50%", transform:"translateX(-50%)", background:"rgba(18,18,18,0.92)", backdropFilter:"blur(20px)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:999, padding:"10px 22px", display:"flex", gap:14, alignItems:"center", boxShadow:"0 8px 32px rgba(0,0,0,0.5)", zIndex:100, whiteSpace:"nowrap" }}>
            <span style={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>🧾 {items.length} item</span>
            <span style={{ width:1, height:14, background:"rgba(255,255,255,0.15)" }}/>
            <span style={{ fontWeight:800, fontSize:14, color:"#FFD93D" }}>{formatRp(total)}</span>
            {people.length>0&&<><span style={{ width:1, height:14, background:"rgba(255,255,255,0.15)" }}/><span style={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>👥 {people.length}</span></>}
          </div>
        )}
      </div>
    </div>
  );
}