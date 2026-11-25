import {
  AmericanExpress, DinersClub, Discover, Elo, Hiper, Hipercard,
  JCB, Maestro, Mastercard, Mir, UnionPay, Visa,
} from "react-svg-credit-card-payment-icons/icons/logo";

const NETWORK_LOGOS = {
  "American Express": AmericanExpress,
  "Diners Club": DinersClub,
  Discover, Elo, Hiper, Hipercard, JCB, Maestro, Mastercard, Mir, UnionPay, Visa,
};

/** Optional demo assets. Detection and formatting still belong to the caller. */
export function PaymentNetworkLogo({ network }: { network: string }) {
  const Logo = NETWORK_LOGOS[network as keyof typeof NETWORK_LOGOS];
  return <span role="status" aria-live="polite" style={{ display: "inline-flex", lineHeight: 0 }}>
    <span style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0 }}>{network}</span>
    {Logo && <Logo aria-hidden="true" focusable="false" style={{ width: 32, height: 20, flexShrink: 0 }} />}
  </span>;
}
