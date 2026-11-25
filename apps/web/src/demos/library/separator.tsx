import Actions from "./separator-actions";
import Answer from "./separator-answer";
import List from "./separator-list";
import Menu from "./separator-menu";
import Menubar from "./separator-menubar";

type Variant = "navigation" | "horizontal" | "vertical" | "decorative" | "menu" | "menubar";

export default function Demo({ variant = "navigation" }: { variant?: Variant }) {
  if (variant === "horizontal") return <List />;
  if (variant === "menu") return <Menu />;
  if (variant === "menubar" || variant === "decorative") return <Menubar />;
  if (variant === "vertical") return <Actions />;
  return <Answer />;
}
