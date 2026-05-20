import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { supabase } from "./lib/supabase";

type SalesForm = {
  date: string;
  counterATotalSales: string;
  counterADiscount: string;
  counterACard: string;
  counterAQR: string;
  counterAMyKasih: string;
  counterBTotalSales: string;
  counterBDiscount: string;
  counterBCard: string;
  counterBQR: string;
  counterBMyKasih: string;
  firstBankIn: string;
  todayLorryTrip: string;
  lastUptodateSales: string;
  lastUptodateLorry: string;
  totalTransaction: string;
};

type Totals = {
  totalCounterA: number;
  totalCounterB: number;
  counterACash: number;
  counterBCash: number;
  totalDailySales: number;
  cashNeedBankIn: number;
  bankInNextDay: number;
  uptodateSales: number;
  uptodateLorry: number;
  averagePerTrans: number;
};

type SavedRecord = {
  id: string;
  sales_date: string;
  total_daily_sales: number;
  cash_need_bank_in: number;
  bank_in_next_day: number;
  uptodate_sales: number;
  uptodate_lorry: number;
  average_per_trans: number;
  created_at: string;
};

const today = new Date().toISOString().slice(0, 10);

const emptyForm: SalesForm = {
  date: today,
  counterATotalSales: "",
  counterADiscount: "",
  counterACard: "",
  counterAQR: "",
  counterAMyKasih: "",
  counterBTotalSales: "",
  counterBDiscount: "",
  counterBCard: "",
  counterBQR: "",
  counterBMyKasih: "",
  firstBankIn: "",
  todayLorryTrip: "",
  lastUptodateSales: "",
  lastUptodateLorry: "",
  totalTransaction: "",
};

function toNumber(value: string): number {
  if (value.trim() === "") return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function money(value: number): string {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function App() {
  const [form, setForm] = useState<SalesForm>(emptyForm);
  const [savedRecords, setSavedRecords] = useState<SavedRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  function updateField(field: keyof SalesForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  const totals = useMemo<Totals>(() => {
    const totalCounterA =
      toNumber(form.counterATotalSales) + toNumber(form.counterADiscount);

    const totalCounterB =
      toNumber(form.counterBTotalSales) + toNumber(form.counterBDiscount);

    const counterACash =
      totalCounterA -
      toNumber(form.counterACard) -
      toNumber(form.counterAQR) -
      toNumber(form.counterAMyKasih);

    const counterBCash =
      totalCounterB -
      toNumber(form.counterBCard) -
      toNumber(form.counterBQR) -
      toNumber(form.counterBMyKasih);

    const totalDailySales = totalCounterA + totalCounterB;
    const cashNeedBankIn = counterACash + counterBCash;
    const bankInNextDay = cashNeedBankIn - toNumber(form.firstBankIn);
    const uptodateSales = totalDailySales + toNumber(form.lastUptodateSales);
    const uptodateLorry =
      toNumber(form.todayLorryTrip) + toNumber(form.lastUptodateLorry);

    const averagePerTrans =
      toNumber(form.totalTransaction) > 0
        ? totalDailySales / toNumber(form.totalTransaction)
        : 0;

    return {
      totalCounterA,
      totalCounterB,
      counterACash,
      counterBCash,
      totalDailySales,
      cashNeedBankIn,
      bankInNextDay,
      uptodateSales,
      uptodateLorry,
      averagePerTrans,
    };
  }, [form]);

  async function loadRecords() {
    const { data, error } = await supabase
      .from("daily_sales")
      .select(
        "id, sales_date, total_daily_sales, cash_need_bank_in, bank_in_next_day, uptodate_sales, uptodate_lorry, average_per_trans, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(`Load failed: ${error.message}`);
      return;
    }

    setSavedRecords(data || []);
  }

  useEffect(() => {
    loadRecords();
  }, []);

  async function saveRecord() {
    setIsSaving(true);
    setMessage("");

    const newRecord = {
      sales_date: form.date,

      counter_a_total_sales: toNumber(form.counterATotalSales),
      counter_a_discount: toNumber(form.counterADiscount),
      counter_a_card: toNumber(form.counterACard),
      counter_a_qr: toNumber(form.counterAQR),
      counter_a_my_kasih: toNumber(form.counterAMyKasih),

      counter_b_total_sales: toNumber(form.counterBTotalSales),
      counter_b_discount: toNumber(form.counterBDiscount),
      counter_b_card: toNumber(form.counterBCard),
      counter_b_qr: toNumber(form.counterBQR),
      counter_b_my_kasih: toNumber(form.counterBMyKasih),

      first_bank_in: toNumber(form.firstBankIn),
      today_lorry_trip: toNumber(form.todayLorryTrip),
      last_uptodate_sales: toNumber(form.lastUptodateSales),
      last_uptodate_lorry: toNumber(form.lastUptodateLorry),
      total_transaction: toNumber(form.totalTransaction),

      total_counter_a: totals.totalCounterA,
      total_counter_b: totals.totalCounterB,
      counter_a_cash: totals.counterACash,
      counter_b_cash: totals.counterBCash,
      total_daily_sales: totals.totalDailySales,
      cash_need_bank_in: totals.cashNeedBankIn,
      bank_in_next_day: totals.bankInNextDay,
      uptodate_sales: totals.uptodateSales,
      uptodate_lorry: totals.uptodateLorry,
      average_per_trans: totals.averagePerTrans,
    };

    const { error } = await supabase.from("daily_sales").insert(newRecord);

    setIsSaving(false);

    if (error) {
      setMessage(`Save failed: ${error.message}`);
      return;
    }

    setMessage("Saved to Supabase successfully.");
    resetForm();
    await loadRecords();
  }

  function resetForm() {
    setForm({ ...emptyForm, date: new Date().toISOString().slice(0, 10) });
  }

  return (
    <main className="page">
      <section className="header-card">
        <div>
          <h1>Daily Sales Calculator</h1>
          <p>Empty fields will be counted as RM0.00</p>
        </div>

        <div className="field date-field">
          <label>Date</label>
          <input
            type="date"
            value={form.date}
            onChange={(event) => updateField("date", event.target.value)}
          />
        </div>
      </section>

      <section className="layout">
        <div className="form-area">
          <div className="card-grid">
            <CounterCard
              title="Counter A"
              totalSales={form.counterATotalSales}
              discount={form.counterADiscount}
              card={form.counterACard}
              qr={form.counterAQR}
              myKasih={form.counterAMyKasih}
              totalCounter={totals.totalCounterA}
              onChange={(field, value) =>
                updateField(`counterA${field}` as keyof SalesForm, value)
              }
            />

            <CounterCard
              title="Counter B"
              totalSales={form.counterBTotalSales}
              discount={form.counterBDiscount}
              card={form.counterBCard}
              qr={form.counterBQR}
              myKasih={form.counterBMyKasih}
              totalCounter={totals.totalCounterB}
              onChange={(field, value) =>
                updateField(`counterB${field}` as keyof SalesForm, value)
              }
            />
          </div>

          <div className="card">
            <h2>Bank In & Lorry</h2>

            <div className="input-grid">
              <MoneyInput
                label="Total transaction of the day"
                value={form.totalTransaction}
                onChange={(value) => updateField("totalTransaction", value)}
              />
              <MoneyInput
                label="1st bank in amount"
                value={form.firstBankIn}
                onChange={(value) => updateField("firstBankIn", value)}
              />
              <MoneyInput
                label="Today lorry trip amount"
                value={form.todayLorryTrip}
                onChange={(value) => updateField("todayLorryTrip", value)}
              />
              <MoneyInput
                label="Last up-to-date sales"
                value={form.lastUptodateSales}
                onChange={(value) => updateField("lastUptodateSales", value)}
              />
              <MoneyInput
                label="Last up-to-date lorry"
                value={form.lastUptodateLorry}
                onChange={(value) => updateField("lastUptodateLorry", value)}
              />
            </div>
          </div>
        </div>

        <aside className="summary-card">
          <h2>Summary</h2>

          <SummaryRow label="Total Daily Sales" value={totals.totalDailySales} bold />
          <SummaryRow label="Counter A Cash Sales" value={totals.counterACash} />
          <SummaryRow label="Counter B Cash Sales" value={totals.counterBCash} />
          <SummaryRow label="Cash Need To Bank In" value={totals.cashNeedBankIn} bold />
          <SummaryRow label="Bank In Next Day" value={totals.bankInNextDay} bold />
          <SummaryRow label="Up-to-date Sales" value={totals.uptodateSales} bold />
          <SummaryRow label="Up-to-date Lorry" value={totals.uptodateLorry} bold />
          <SummaryRow label="Average Per Transaction" value={totals.averagePerTrans} bold />

          {message && <p className="status-message">{message}</p>}

          <div className="button-row">
            <button onClick={saveRecord} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button className="secondary" onClick={resetForm} disabled={isSaving}>
              Reset
            </button>
          </div>
        </aside>
      </section>

      <section className="card saved-card">
        <h2>Saved Records</h2>

        {savedRecords.length === 0 ? (
          <p className="empty-text">No saved records yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Total Sales</th>
                  <th>Cash Need Bank In</th>
                  <th>Bank In Next Day</th>
                  <th>Up-to-date Sales</th>
                  <th>Up-to-date Lorry</th>
                  <th>Average / Trans</th>
                </tr>
              </thead>
              <tbody>
                {savedRecords.map((record) => (
                  <tr key={record.id}>
                    <td>{record.sales_date}</td>
                    <td>{money(record.total_daily_sales)}</td>
                    <td>{money(record.cash_need_bank_in)}</td>
                    <td>{money(record.bank_in_next_day)}</td>
                    <td>{money(record.uptodate_sales)}</td>
                    <td>{money(record.uptodate_lorry)}</td>
                    <td>{money(record.average_per_trans)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

type CounterCardProps = {
  title: string;
  totalSales: string;
  discount: string;
  card: string;
  qr: string;
  myKasih: string;
  totalCounter: number;
  onChange: (
    field: "TotalSales" | "Discount" | "Card" | "QR" | "MyKasih",
    value: string
  ) => void;
};

function CounterCard(props: CounterCardProps) {
  return (
    <div className="card">
      <h2>{props.title}</h2>

      <MoneyInput
        label="Total sales"
        value={props.totalSales}
        onChange={(value) => props.onChange("TotalSales", value)}
      />
      <MoneyInput
        label="Discount"
        value={props.discount}
        onChange={(value) => props.onChange("Discount", value)}
      />

      <div className="counter-total">
        Total {props.title}: {money(props.totalCounter)}
      </div>

      <MoneyInput
        label="Card payment sales"
        value={props.card}
        onChange={(value) => props.onChange("Card", value)}
      />
      <MoneyInput
        label="QR / ePayment sales"
        value={props.qr}
        onChange={(value) => props.onChange("QR", value)}
      />
      <MoneyInput
        label="MyKasih sales"
        value={props.myKasih}
        onChange={(value) => props.onChange("MyKasih", value)}
      />
    </div>
  );
}

type MoneyInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function MoneyInput({ label, value, onChange }: MoneyInputProps) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="number"
        min="0"
        step="0.01"
        placeholder="0.00"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

type SummaryRowProps = {
  label: string;
  value: number;
  bold?: boolean;
};

function SummaryRow({ label, value, bold = false }: SummaryRowProps) {
  return (
    <div className={bold ? "summary-row bold" : "summary-row"}>
      <span>{label}</span>
      <strong>{money(value)}</strong>
    </div>
  );
}

export default App;
