import Outline from "./button-group/outline";
import Ghost from "./button-group/ghost";
import Subtle from "./button-group/subtle";
import Solid from "./button-group/solid";
import Icon from "./button-group/icon";
import Vertical from "./button-group/vertical";
import Nested from "./button-group/nested";
import Split from "./button-group/split";
import Sizes from "./button-group/sizes";
import Separator from "./button-group/separator";

const examples = { related: Outline, outline: Outline, ghost: Ghost, subtle: Subtle, solid: Solid, icon: Icon, vertical: Vertical, nested: Nested, split: Split, sizes: Sizes, separator: Separator };
export type ButtonGroupExample = keyof typeof examples;

export default function Demo({ example = "outline" }: { example?: ButtonGroupExample }) {
  const Example = examples[example];
  return <Example />;
}
