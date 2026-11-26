import { useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Calculator, Coins, Gem, House, Landmark, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { calculateZakat } from "@/lib/calculator";
import type { AssetInput, AssetKind } from "@/lib/calculator";
import { formatEgp, parseAmount } from "@/lib/format";

type Fields = { value: string; nisab: string; debt: string; hawl: boolean };
const initial: Record<AssetKind, Fields> = {
  cash: { value: "", nisab: "", debt: "", hawl: false },
  property: { value: "", nisab: "", debt: "", hawl: false },
  gold: { value: "", nisab: "", debt: "", hawl: false },
  silver: { value: "", nisab: "", debt: "", hawl: false },
};

const cards: { kind: AssetKind; title: string; subtitle: string; icon: typeof Coins; hint: string }[] = [
  { kind: "cash", title: "الأموال النقدية", subtitle: "النقد والمدخرات والأرصدة", icon: Coins, hint: "أدخل إجمالي النقد والمدخرات التي تملكها." },
  { kind: "property", title: "العقارات والأراضي المعدة للبيع", subtitle: "الأصول المقصودة للتجارة والبيع", icon: House, hint: "أدخل القيمة السوقية الحالية للعقار أو الأرض المعدة للبيع، وليس العقار المخصص للسكن أو الاستخدام الشخصي." },
  { kind: "gold", title: "الذهب", subtitle: "قيمة الذهب المملوك", icon: Gem, hint: "أدخل القيمة السوقية الحالية للذهب الخاضع للزكاة. مسائل حليّ الاستعمال لها تفصيل فقهي." },
  { kind: "silver", title: "الفضة", subtitle: "قيمة الفضة المملوكة", icon: Landmark, hint: "أدخل القيمة السوقية الحالية للفضة الخاضعة للزكاة." },
];

export default function App() {
  const [fields, setFields] = useState(initial);
  const [goldGramPrice, setGoldGramPrice] = useState("");
  const [notice, setNotice] = useState("");
  const [backendResult, setBackendResult] = useState<{ totalZakat: number } | null>(null);

  const cashNisab = useMemo(() => 85 * parseAmount(goldGramPrice), [goldGramPrice]);

  const inputs: AssetInput[] = cards.map(({ kind, title }) => {
    const f = fields[kind];
    const nisab = kind === "silver" ? parseAmount(f.nisab) : kind === "gold" ? parseAmount(f.nisab) : cashNisab;
    return {
      kind,
      label: title,
      value: parseAmount(f.value),
      nisabValue: nisab,
      debt: parseAmount(f.debt),
      hawlComplete: f.hawl,
    };
  });
  const result = calculateZakat(inputs);

  function update(kind: AssetKind, key: keyof Fields, value: string | boolean) {
    setFields((old) => ({ ...old, [kind]: { ...old[kind], [key]: value } }));
    setBackendResult(null);
  }

  async function calculateWithRust() {
    try {
      const response = await invoke<{ totalZakat: number }>("calculate_zakat", { assets: inputs });
      setBackendResult(response);
      setNotice("تم الحساب باستخدام محرك Rust.");
    } catch {
      setNotice("تعذر الاتصال بمحرك Rust. يتم عرض نتيجة الحساب المحلي في الواجهة.");
      setBackendResult(null);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark"><Calculator size={23} /></div>
        <div>
          <div className="eyebrow">حاسبة مالية مبسطة</div>
          <h1>حاسبة الزكاة</h1>
        </div>
        <div className="topbar-spacer" />
        <span className="currency-pill">الجنيه المصري · EGP</span>
      </header>

      <section className="intro">
        <div>
          <span className="section-kicker">احسب زكاتك بوضوح</span>
          <h2>أدِّ حق المال، وراجع تفاصيل الحساب</h2>
          <p>أدخل قيمة كل نوع من الأموال، والنصاب، واكتمال الحول القمري لحساب تقديري للزكاة بنسبة ٢٫٥٪.</p>
        </div>
        <div className="intro-icon"><ShieldCheck size={34} /></div>
      </section>

      <Card className="nisab-card">
        <div className="card-heading">
          <div className="heading-icon"><Gem size={19} /></div>
          <div>
            <h3>سعر جرام الذهب عيار ٢١</h3>
            <p>يُستخدم لتقدير نصاب الأموال النقدية والعقارات المعدة للتجارة.</p>
          </div>
        </div>
        <label className="field-label" htmlFor="gold-price">سعر الجرام بالجنيه المصري</label>
        <input id="gold-price" inputMode="decimal" value={goldGramPrice}
          onChange={(e) => setGoldGramPrice(e.target.value)} placeholder="أدخل السعر الحالي يدويًا" />
        <div className="nisab-value">النصاب المرجعي: {goldGramPrice ? formatEgp(cashNisab) : "أدخل سعر الجرام أولاً"} <small>(85 جرامًا × سعر الجرام)</small></div>
      </Card>

      <div className="section-title">
        <div><span className="section-kicker">بيانات الأموال</span><h2>أصولك الخاضعة للزكاة</h2></div>
        <span className="rate-chip">نسبة الزكاة ٢٫٥٪</span>
      </div>

      <div className="asset-grid">
        {cards.map(({ kind, title, subtitle, icon: Icon, hint }) => (
          <Card className="asset-card" key={kind}>
            <div className="asset-heading">
              <div className="asset-icon"><Icon size={20} /></div>
              <div><h3>{title}</h3><p>{subtitle}</p></div>
            </div>
            <p className="hint">{hint}</p>
            <label className="field-label" htmlFor={`${kind}-value`}>القيمة الحالية بالجنيه المصري</label>
            <input id={`${kind}-value`} inputMode="decimal" placeholder="0.00" value={fields[kind].value}
              onChange={(e) => update(kind, "value", e.target.value)} />
            {kind === "silver" && <>
              <label className="field-label" htmlFor="silver-nisab">قيمة نصاب الفضة بالجنيه (أدخلها وفق السعر الحالي)</label>
              <input id="silver-nisab" inputMode="decimal" placeholder="قيمة 595 جرام فضة خالصة" value={fields.silver.nisab}
                onChange={(e) => update("silver", "nisab", e.target.value)} />
            </>}
            {kind === "gold" && <>
              <label className="field-label" htmlFor="gold-nisab">قيمة نصاب الذهب بالجنيه (أدخلها وفق السعر المعتمد)</label>
              <input id="gold-nisab" inputMode="decimal" placeholder="قيمة 85 جرام ذهب" value={fields.gold.nisab}
                onChange={(e) => update("gold", "nisab", e.target.value)} />
            </>}
            <label className="field-label" htmlFor={`${kind}-debt`}>ديون حالّة قابلة للخصم بحسب حالتك (اختياري)</label>
            <input id={`${kind}-debt`} inputMode="decimal" placeholder="0.00" value={fields[kind].debt}
              onChange={(e) => update(kind, "debt", e.target.value)} />
            <label className="checkbox-row">
              <input type="checkbox" checked={fields[kind].hawl} onChange={(e) => update(kind, "hawl", e.target.checked)} />
              <span>مرّ حول قمري كامل على هذا المال</span>
            </label>
          </Card>
        ))}
      </div>

      <Card className="result-card">
        <div className="result-top">
          <div><span className="section-kicker">ملخص الحساب التقديري</span><h2>الزكاة المستحقة</h2></div>
          <div className="result-icon"><Calculator size={24} /></div>
        </div>
        <div className="total-amount">{formatEgp(result.totalZakat)}</div>
        <p className="result-caption">إجمالي الزكاة على البنود التي بلغت النصاب واكتمل حولها وفق المدخلات.</p>
        <div className="result-breakdown">
          {result.items.map((item) => (
            <div className="breakdown-row" key={item.kind}>
              <div><strong>{item.label}</strong><small>{item.reason}</small></div>
              <strong>{formatEgp(item.zakat)}</strong>
            </div>
          ))}
        </div>
        <div className="result-actions">
          <Button onClick={calculateWithRust}><Calculator size={17} /> إعادة الحساب بمحرك Rust</Button>
          <Button variant="secondary" onClick={() => { setFields(initial); setGoldGramPrice(""); setNotice(""); setBackendResult(null); }}>مسح البيانات</Button>
        </div>
        {notice && <p className="status-note" role="status">{notice} {backendResult && `الإجمالي من Rust: ${formatEgp(backendResult.totalZakat)}`}</p>}
      </Card>

      <Card className="disclaimer">
        <div className="disclaimer-title"><Info size={19} /><h3>تنبيه شرعي مهم ومصادر المنهج</h3></div>
        <p>هذه أداة حسابية مساعدة وليست جهة إفتاء. تستند النسبة ٢٫٥٪ ونصاب الأموال النقدية إلى فتاوى منشورة لدار الإفتاء المصرية، ومنها تقدير النصاب بقيمة ٨٥ جرامًا من الذهب عيار ٢١، مع اشتراط الحول القمري ومراعاة الديون والحوائج الأصلية.</p>
        <p><strong>تنبيه بشأن فصل الأنواع:</strong> تعرض هذه النسخة كل فئة على حدة بناءً على نطاق طلب المستخدم. لكن دار الإفتاء المصرية نشرت فتوى رقم ٨٠٧٣ بتاريخ ٣١ أكتوبر ٢٠٢٣ تقرر ضم الأموال النقدية إلى عروض التجارة إذا حال الحول على الجميع وبلغ مجموعهما النصاب. لذلك لا تعتبر طريقة الفصل هنا تمثيلًا كاملًا لكل أحكام الفتوى. العقارات المعدة للبيع تعامل في الفقه ضمن عروض التجارة، بخلاف عقار السكن أو الاستخدام الشخصي.</p>
        <p><strong>الذهب والفضة:</strong> لهذه الأعيان أنصبة وأحكام تفصيلية. تعرض النسخة إدخال قيمة نصاب الذهب والفضة يدويًا لتجنب افتراض أسعار لحظية أو تعميم حكم حليّ الاستعمال. وتحتاج مسألة حلي المرأة إلى مراجعة فتوى خاصة.</p>
        <p><strong>مهم:</strong> يجب أن تكون الأسعار المدخلة معاصرة لتاريخ إخراج الزكاة. لا تجلب الحاسبة أسعار الذهب أو الفضة تلقائيًا. كما أن حساب الديون والحوائج الأصلية قد يختلف بحسب الحالة الشخصية؛ راجع دار الإفتاء عند وجود حالة مركبة.</p>
        <div className="source-links">
          <a href="https://www.dar-alifta.org/ar/fatwa/details/18349" target="_blank" rel="noreferrer">فتوى نصاب زكاة المال (٧٥٠٦)</a>
          <a href="https://www.dar-alifta.org/ar/Fatwa/Details/19754" target="_blank" rel="noreferrer">فتوى ضم النقد إلى عروض التجارة (٨٠٧٣)</a>
          <a href="https://www.dar-alifta.org/ar/fatwa/details/12328" target="_blank" rel="noreferrer">فتوى زكاة الذهب والحلي</a>
        </div>
        <small className="footer-note">الإصدار التجريبي 0.1.0 · لا يتم إرسال بياناتك إلى أي خادم.</small>
      </Card>
    </main>
  );
}
