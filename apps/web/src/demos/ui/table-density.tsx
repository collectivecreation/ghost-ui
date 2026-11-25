import type { TableDensity } from "@/components/ui/table";
import { TableVariantDemo } from "./table-variants";

export function TableDensityDemo({
  density = "default",
}: {
  density?: TableDensity;
}) {
  return <TableVariantDemo density={density} />;
}
export default TableDensityDemo;
