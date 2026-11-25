import { buttonVariants } from "@/components/ui/button";

export default function ButtonAsLinkDemo() {
  return <a href="#usage" className={buttonVariants({ variant: "outline", size: "sm" })}>View usage</a>;
}
