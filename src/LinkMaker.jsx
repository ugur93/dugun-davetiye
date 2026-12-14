import { useState } from "react";

// A small form for the couple (open …/?link): type a name, get a personal link.
// The name lives only in the link; nothing is saved anywhere.
export default function LinkMaker() {
  const [name, setName] = useState("");
  const [sen, setSen] = useState(false);
  const [aile, setAile] = useState(false);
  const [lang, setLang] = useState("");
  const [copied, setCopied] = useState(false);

  const q = new URLSearchParams();
  const n = name.replace(/\s+/g, " ").trim();
  if (n) q.set("misafir", n);
  if (lang) q.set("lang", lang);
  let link = location.origin + import.meta.env.BASE_URL + (q.toString() ? "?" + q : "");
  if (n && sen) link += "&sen";
  if (n && aile) link += "&aile";

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: link });
      document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="linkmaker">
      <h1>Kişiye özel link</h1>
      <label>İsim (kartta “Sevgili …,” diye görünür)
        <input value={name} maxLength={40} placeholder="Ayşe Teyze" onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className="chk"><input type="checkbox" checked={sen} onChange={(e) => setSen(e.target.checked)} /> “sen” diye hitap et (yoksa “siz”)</label>
      <label className="chk"><input type="checkbox" checked={aile} onChange={(e) => setAile(e.target.checked)} /> Aile / çift (Norveççe “dere”, yoksa “du”)</label>
      <label>Dil
        <select value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="">Telefonun diline göre</option>
          <option value="tr">Türkçe</option>
          <option value="no">Norsk</option>
        </select>
      </label>
      <output>{link}</output>
      <div className="lm-row">
        <button onClick={copy}>{copied ? "Kopyalandı ✓" : "Linki kopyala"}</button>
        <a href={link} target="_blank" rel="noreferrer">Önizle</a>
      </div>
    </div>
  );
}
