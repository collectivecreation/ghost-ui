export type SourceStatus = "Ready" | "Syncing" | "Queued" | "Failed" | "Paused";
export type Source = {
  id: string;
  name: string;
  detail: string;
  connection: string;
  status: SourceStatus;
  activity: string;
  owner: string;
};
export const sourceFixtures: Source[] = [
  {
    id: "handbook",
    name: "Product handbook.pdf",
    detail: "PDF · 2.4 MB",
    connection: "Uploaded file",
    status: "Ready",
    activity: "18 Oct, 09:42",
    owner: "Maya Chen",
  },
  {
    id: "help",
    name: "Help center",
    detail: "Web · 148 pages",
    connection: "Website",
    status: "Syncing",
    activity: "18 Oct, 09:40",
    owner: "Noah Williams",
  },
  {
    id: "release",
    name: "Release notes",
    detail: "Web · 26 pages",
    connection: "Website",
    status: "Queued",
    activity: "18 Oct, 09:38",
    owner: "Maya Chen",
  },
  {
    id: "faq",
    name: "Customer FAQs.csv",
    detail: "CSV · 840 rows",
    connection: "Uploaded file",
    status: "Failed",
    activity: "18 Oct, 09:37",
    owner: "Sofia Patel",
  },
  {
    id: "api",
    name: "API reference",
    detail: "Web · 92 pages",
    connection: "Website",
    status: "Ready",
    activity: "17 Oct, 16:20",
    owner: "Noah Williams",
  },
  {
    id: "policies",
    name: "Workspace policies",
    detail: "Docs · 12 pages",
    connection: "Google Drive",
    status: "Paused",
    activity: "16 Oct, 11:08",
    owner: "Maya Chen",
  },
];

const additionalNames = [
  "Getting started",
  "Security overview",
  "Billing guide",
  "Workspace setup",
  "Integration guide",
  "Troubleshooting",
  "API changelog",
  "Data retention policy",
  "SSO configuration",
  "Roles and permissions",
  "Import guide",
  "Automation reference",
  "Product glossary",
  "Migration checklist",
  "Usage limits",
  "Support playbook",
  "Release archive",
  "Design guidelines",
];
sourceFixtures.push(
  ...additionalNames.map(
    (name, index): Source => ({
      id: `source-${index + 7}`,
      name,
      detail: index % 2 ? "Web · 18 pages" : "PDF · 1.2 MB",
      connection: index % 2 ? "Website" : "Uploaded file",
      status: index % 5 === 0 ? "Queued" : "Ready",
      activity: "16 Oct, 10:20",
      owner: index % 2 ? "Noah Williams" : "Maya Chen",
    }),
  ),
);
