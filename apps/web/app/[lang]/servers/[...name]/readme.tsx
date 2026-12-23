import { cacheLife } from "next/cache";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { Collapse } from "@/app/collapse";
import { readmePictures } from "@/lib/readme-pictures";
import { CodeBlock } from "./code-block";

// READMEs are third-party HTML+Markdown: raw HTML is parsed, then sanitized (GitHub's allow-list), so no script or handlers survive.
const schema = { ...defaultSchema, attributes: { ...defaultSchema.attributes, img: [...(defaultSchema.attributes?.img ?? []), "align"] } };

// Parsing a README (Markdown + raw HTML + sanitizing) is the costliest part of a detail page: cached by its text and base,
// so crawlers walking thousands of pages do not parse the same README again.
export async function CachedReadme(props: { md: string; base: { raw: string; blob: string } }) {
  "use cache";
  cacheLife("days");
  return <Readme {...props} />;
}

export function Readme({ md, base }: { md: string; base: { raw: string; blob: string } }) {
  // Relative links point into the repo: images load from raw files, other links open on GitHub.
  const resolve = (url: string, key: string) => {
    if (url.startsWith("#") || /^(https?|mailto):/i.test(url)) return url;
    if (url.startsWith("//")) return `https:${url}`;
    if (/^[a-z][\w+.-]*:/i.test(url)) return ""; // javascript:, data: and other schemes
    try {
      return new URL(url.replace(/^\.?\//, ""), key === "src" ? base.raw : base.blob).toString();
    } catch {
      return "";
    }
  };
  return (
    <Collapse max={600}>
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], [readmePictures, (url: string) => resolve(url, "src")]]}
        urlTransform={resolve}
        components={{
          // `node` is react-markdown's AST node: dropped so it does not land in the DOM.
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text, @typescript-eslint/no-unused-vars
          img: ({ node, ...p }) => <img {...p} loading="lazy" referrerPolicy="no-referrer" />,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          pre: ({ node, ...p }) => <CodeBlock {...p} />,
          // Demoted two levels so a README's own title never outranks the page's h1/h2.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          h1: ({ node, ...p }) => <h3 {...p} />,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          h2: ({ node, ...p }) => <h4 {...p} />,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          h3: ({ node, ...p }) => <h5 {...p} />,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          h4: ({ node, ...p }) => <h6 {...p} />,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          a: ({ node, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer ugc nofollow" />,
        }}
      >
        {md}
      </ReactMarkdown>
    </div>
    </Collapse>
  );
}
