import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/ui/checkbox-group";

const accountValues = ["view", "manage"];
const manageValues = ["create", "edit", "delete"];

export default function NestedParentCheckboxDemo() {
  const [account, setAccount] = useState<string[]>(["view"]);
  const [manage, setManage] = useState<string[]>(["create"]);
  return (
    <div style={{ width: 290, maxWidth: "100%" }}>
      <CheckboxGroup
        aria-label="User permissions"
        value={account}
        allValues={accountValues}
        onValueChange={(next) => {
          setManage(next.includes("manage") ? manageValues : []);
          setAccount(next);
        }}
      >
        <CheckboxGroup.Rows inset={0}>
          <Checkbox.Row>
            <Checkbox.Root
              aria-label="User permissions"
              parent
            >
              <Checkbox.Indicator />
            </Checkbox.Root>
            <span aria-hidden="true">User permissions</span>
          </Checkbox.Row>
          <Checkbox.Row style={{ paddingInlineStart: "var(--space-6)" }}>
            <Checkbox.Root aria-label="View dashboard" value="view"><Checkbox.Indicator /></Checkbox.Root>
            <span aria-hidden="true">View dashboard</span>
          </Checkbox.Row>
        </CheckboxGroup.Rows>
        <CheckboxGroup
          aria-label="Manage users"
          value={manage}
          allValues={manageValues}
          onValueChange={(next) => {
            setManage(next);
            setAccount((current) => next.length === manageValues.length
              ? Array.from(new Set([...current, "manage"]))
              : current.filter((item) => item !== "manage"));
          }}
        >
          <CheckboxGroup.Rows inset={0}>
            <Checkbox.Row style={{ paddingInlineStart: "var(--space-6)" }}>
              <Checkbox.Root
                aria-label="Manage users"
                parent
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
              <span aria-hidden="true">Manage users</span>
            </Checkbox.Row>
            {manageValues.map((value) => <Checkbox.Row key={value} style={{ paddingInlineStart: "var(--space-10)" }}>
              <Checkbox.Root aria-label={`${value[0].toUpperCase() + value.slice(1)} users`} value={value}><Checkbox.Indicator /></Checkbox.Root>
              <span aria-hidden="true">{value[0].toUpperCase() + value.slice(1)} users</span>
            </Checkbox.Row>)}
          </CheckboxGroup.Rows>
        </CheckboxGroup>
      </CheckboxGroup>
    </div>
  );
}
