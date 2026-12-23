export const CUTOVER_TITLE = "Documentation for crash recovery during a rolling cutover";

export const CUTOVER_ISSUE = { title: CUTOVER_TITLE, body: "" } as const;

export const GUIDE_MARKDOWN = `# plugkit public demo

The public input contract has changed. Tools accept only a named fixture.

## classify_issue

Requires fixture \`cutover\`. The server classifies this title:

Documentation for crash recovery during a rolling cutover

The keyword rule matches bug before documentation.

## outline_markdown

Requires fixture \`guide\`. The server outlines this help text.

## Limits

Public, read-only tools. No API keys. Calls do not fetch URLs, write storage, or accept arbitrary text.
`;

export const CLASSIFY_FIXTURE = "cutover";
export const OUTLINE_FIXTURE = "guide";
