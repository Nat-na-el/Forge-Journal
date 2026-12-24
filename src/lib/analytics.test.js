// First unit tests: the shared analytics every report page relies on.
import {
  pnlOf,
  isExecuted,
  money,
  ratio,
  tradeStats,
  equityCurve,
  drawdown,
  streaks,
} from "./analytics";

const trade = (pnl, extra = {}) => ({
  pnl,
  status: "executed",
  openDateTime: "2026-12-01T10:00",
  closeDateTime: "2026-12-01T11:00",
  pair: "EURUSD",
  ...extra,
});

test("pnlOf and isExecuted handle missing data", () => {
  expect(pnlOf(null)).toBe(0);
  expect(pnlOf({ pnl: "12.5" })).toBe(12.5);
  expect(isExecuted(null)).toBe(false);
  expect(isExecuted({ status: "pending" })).toBe(false);
  expect(isExecuted({})).toBe(true);
});

test("money and ratio formatting", () => {
  expect(money(1234.5)).toBe("+$1,234.50");
  expect(money(-20)).toBe("-$20.00");
  expect(money(0)).toBe("$0.00");
  expect(ratio(Infinity)).toBe("∞");
  expect(ratio(NaN)).toBe("—");
  expect(ratio(1.5)).toBe("1.50");
});

test("tradeStats ignores pending trades", () => {
  const stats = tradeStats([
    trade(100),
    trade(-50),
    trade(999, { status: "pending" }),
  ]);
  expect(stats.net).toBe(50);
  expect(stats.wins).toBe(1);
  expect(stats.losses).toBe(1);
  expect(stats.winRate).toBe(50);
  expect(stats.profitFactor).toBe(2);
});

test("tradeStats with no trades is all zeros, not NaN", () => {
  const stats = tradeStats([]);
  expect(stats.net).toBe(0);
  expect(stats.winRate).toBe(0);
  expect(Number.isNaN(stats.profitFactor)).toBe(false);
});

test("equityCurve and drawdown follow chronological P&L", () => {
  const trades = [
    trade(100, { closeDateTime: "2026-12-01T11:00" }),
    trade(-150, { closeDateTime: "2026-12-02T11:00" }),
    trade(200, { closeDateTime: "2026-12-03T11:00" }),
  ];
  const curve = equityCurve(trades);
  expect(curve[curve.length - 1].value).toBe(150);
  expect(drawdown(trades)).toBe(150);
});

test("streaks counts consecutive wins and losses", () => {
  const trades = [trade(10), trade(10), trade(-5), trade(-5), trade(-5)];
  const s = streaks(trades);
  expect(s.longestWin).toBe(2);
  expect(s.longestLoss).toBe(3);
});
