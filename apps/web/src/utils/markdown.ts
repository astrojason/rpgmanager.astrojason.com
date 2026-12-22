import { marked } from "marked";
import { autoLinkEntitiesInHtml, parseMarkdownWithLinks } from "@/utils/markdownLinking";
import type { AutoLinkEntity } from "@/utils/markdownLinking";

export type { AutoLinkEntity };

export function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { breaks: true, gfm: true }) as string;
}

export function renderMarkdownWithLinks(
  markdown: string,
  isAdmin: boolean = false,
  entities?: AutoLinkEntity[]
): string {
  const html = renderMarkdown(markdown);
  const linked = parseMarkdownWithLinks(html, isAdmin, entities ?? []);
  return entities?.length ? autoLinkEntitiesInHtml(linked, entities) : linked;
}

