import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Calculator, Coins, Gem, House, Landmark, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatEgpMinor } from "@/lib/format";

type AssetKind = "cash" | "property" | "gold" | "silver";
type CalculationItem = {
  label: string;
  netValueMinor: string;
  nisabMinor: string | null;
  eligible: boolean;
  zakatMinor: string;
  reason: string;
};
type CalculationResult = {
  items: CalculationItem[];
  totalZakatMinor: string;
  totalEligibleValueMinor: string;
};

type Fields = { value: string; nisab: string; debt: string; hawl: boolean };
const initial: Record<AssetKind, Fields> = {
  cash: { value: "", nisab: "", debt: "", hawl: false },
  property: { value: "", nisab: "", debt: "", hawl: false },
  gold: { value: "", nisab: "", debt: "", hawl: false },
  silver: { value: "", nisab: "", debt: "", hawl: false },
};

const cards: { kind: AssetKind; title: string; subtitle: string; icon: typeof Coins; hint: string }[] = [
  { kind: "cash", title: "الأموال النقدية", subtitle: "النقد والمدخرات والأرصدة", icon: Coins, hint: "أدخل إجمالي النقد والمدخرات التي تملكها." },
  { kind: "property", title: "حصيلة بيع عقار أو أرض للتجارة", subtitle: "المبالغ الناتجة عن البيع", icon: House, hint: "أدخل حصيلة بيع العقار أو الأرض التي اقتنيت للتجارة فقط. لا تدخل القيمة السوقية لعقار لم يُبع أو عقار السكن أو الاستخدام الشخصي." },
  { kind: "gold", title: "الذهب", subtitle: "قيمة الذهب المملوك", icon: Gem, hint: "أدخل القيمة السوقية الحالية للذهب الخاضع للزكاة. مسائل حليّ الاستعمال لها تفصيل فقهي." },
  { kind: "silver", title: "الفضة", subtitle: "قيمة الفضة المملوكة", icon: Landmark, hint: "أدخل القيمة السوقية الحالية للفضة الخاضعة للزكاة." },
];

export default function App() {
  const [fields, setFields] = useState(initial);
  const [goldGramPrice, setGoldGramPrice] = useState("");
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState("");
  const [isCalculating, setIsCalculating] = useState(false);

  function update(kind: AssetKind, key: keyof Fields, value: string | boolean) {
    setFields((old) => ({ ...old, [kind]: { ...old[kind], [key]: value } }));
    setResult(null);
    setError("");
  }

  async function calculateWithRust() {
    setIsCalculating(true);
    setError("");
    try {
      const assets = cards.map(({ kind, title }) => ({
        kind,
        label: title,
        value: fields[kind].value,
        nisabValue: kind === "gold" || kind === "silver" ? fields[kind].nisab : "",
        debt: fields[kind].debt,
        hawlComplete: fields[kind].hawl,
      }));
      const response = await invoke<CalculationResult>("calculate_zakat", {
        assets,
        goldGramPrice,
      });
      setResult(response);
    } catch (cause) {
      setResult(null);
      setError(typeof cause === "string" ? cause : "تعذر حساب الزكاة باستخدام محرك Rust.");
    } finally {
      setIsCalculating(false);
    }
  }

  function clearForm() {
    setFields(initial);
    setGoldGramPrice("");
    setResult(null);
    setError("");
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
          <p>يضم محرك الحساب النقد وحصيلة بيع العقار المقتنى للتجارة في نصاب واحد عند اكتمال الحول على الجميع، ويحسب الذهب والفضة على حدة.</p>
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
          onChange={(e) => { setGoldGramPrice(e.target.value); setResult(null); setError(""); }} placeholder="أدخل السعر الحالي يدويًا" />
        <div className="nisab-value">يحدد Rust النصاب المرجعي: 85 جرامًا × سعر الجرام</div>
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
        <div className="total-amount">{result ? formatEgpMinor(result.totalZakatMinor) : "—"}</div>
        <p className="result-caption">إجمالي الزكاة على البنود التي بلغت النصاب واكتمل حولها وفق المدخلات.</p>
        <div className="result-breakdown">
          {result?.items.map((item) => (
            <div className="breakdown-row" key={item.label}>
              <div>
                <strong>{item.label}</strong>
                <small>الصافي: {formatEgpMinor(item.netValueMinor)}</small>
                {item.nisabMinor && <small>النصاب: {formatEgpMinor(item.nisabMinor)}</small>}
                <small>{item.reason}</small>
              </div>
              <strong>{formatEgpMinor(item.zakatMinor)}</strong>
            </div>
          ))}
        </div>
        <div className="result-actions">
          <Button onClick={calculateWithRust} disabled={isCalculating}>
            <Calculator size={17} /> {isCalculating ? "جارٍ الحساب..." : "أحسب الزكاة"}
          </Button>
          <Button variant="secondary" onClick={clearForm}>مسح البيانات</Button>
        </div>
        {!result && !error && <p className="status-note" role="status">أدخل البيانات ثم اضغط «أحسب الزكاة» لعرض نتيجة محرك Rust.</p>}
        {error && <p className="status-note" role="alert">{error}</p>}
      </Card>

      <Card className="disclaimer">
        <div className="disclaimer-title"><Info size={19} /><h3>تنبيه شرعي مهم ومصادر المنهج</h3></div>
        <p>هذه أداة حسابية مساعدة وليست جهة إفتاء. وفق فتوى دار الإفتاء المصرية رقم ٨٠٧٣، يضم النقد إلى عروض التجارة بعد تقويمها، فإذا حال الحول على الجميع وبلغ مجموعهما نصاب ٨٥ جرامًا من الذهب عيار ٢١، وجبت زكاة واحدة بنسبة ٢٫٥٪ من المجموع.</p>
        <p><strong>حدود تطبيق الفتوى:</strong> في هذا النموذج، تعني عروض التجارة حصيلة بيع عقار أو أرض اقتنيت للتجارة؛ لا تدخل القيمة السوقية لعقار لم يُبع، ولا عقار السكن أو الاستخدام الشخصي. لا تعمم هذه المعالجة على حالات عقارية أخرى دون فتوى مناسبة. يجب تأكيد اكتمال الحول لكل مبلغ غير صفري مشارك في الحساب.</p>
        <p><strong>النقد والديون:</strong> خانة الدين مجرد إدخال تقديري وليست حكمًا آليًا بأن كل دين يخصم؛ تنزيل الدين وشروطه يحتاجان إلى تحديد فقهي بحسب الحالة. راجع دار الإفتاء عند وجود حالة مركبة.</p>
        <p><strong>الذهب والفضة:</strong> لهذه الأعيان أنصبة وأحكام تفصيلية. تعرض النسخة إدخال قيمة نصاب الذهب والفضة يدويًا لتجنب افتراض أسعار لحظية أو تعميم حكم حليّ الاستعمال. وتحتاج مسألة حلي المرأة إلى مراجعة فتوى خاصة.</p>
        <p><strong>مهم:</strong> يجب أن تكون الأسعار المدخلة معاصرة لتاريخ إخراج الزكاة. لا تجلب الحاسبة أسعار الذهب أو الفضة تلقائيًا. كما أن حساب الديون والحوائج الأصلية قد يختلف بحسب الحالة الشخصية؛ راجع دار الإفتاء عند وجود حالة مركبة.</p>
        <div className="source-links">
          <a href="https://www.dar-alifta.org/ar/fatwa/details/18349" target="_blank" rel="noreferrer">فتوى نصاب زكاة المال (٧٥٠٦)</a>
          <a href="https://www.dar-alifta.org/ar/fatwa/details/19754" target="_blank" rel="noreferrer">فتوى ضم النقد إلى عروض التجارة (٨٠٧٣)</a>
          <a href="https://www.dar-alifta.org/ar/fatwa/details/12328" target="_blank" rel="noreferrer">فتوى زكاة الذهب والحلي</a>
        </div>
        <small className="footer-note">الإصدار التجريبي 0.1.0 · لا يتم إرسال بياناتك إلى أي خادم.</small>
      </Card>
    </main>
  );
}
