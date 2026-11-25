import { CopyPageActions } from "@web/docs/CopyPageActions";

const copyPageProps = {
  title: "Button Group",
  markdown: "# Button Group\n\nA labelled cluster for related actions.",
  pageUrl: "https://ghost-ui.com/components/button-group",
  markdownUrl: "https://ghost-ui.com/api/markdown?kind=components&slug=button-group",
  baseUIUrl: "https://base-ui.com/react/components/menu#api-reference",
};

export default function ButtonGroupCopyPageDemo() {
  return <CopyPageActions {...copyPageProps} />;
}

export function ButtonGroupCopyPageCompactDemo() {
  return (
    <CopyPageActions {...copyPageProps} compact />
  );
}
