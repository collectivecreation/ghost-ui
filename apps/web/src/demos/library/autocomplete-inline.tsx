import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, PLAIN_OPTIONS } from "./autocomplete-shared";

export default function InlineAutocompleteDemo() {
  const inputId = React.useId();
  return <DemoFrame><Field.Label htmlFor={inputId}>Inline autocomplete</Field.Label><Autocomplete.Root items={PLAIN_OPTIONS} mode="both" inline open autoHighlight>
    <Autocomplete.Input id={inputId} placeholder="Start typing a fruit…" /><div className="ui-autocomplete-inline-list"><Autocomplete.List>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.List><Autocomplete.Empty>No fruits match that search.</Autocomplete.Empty></div>
  </Autocomplete.Root></DemoFrame>;
}
