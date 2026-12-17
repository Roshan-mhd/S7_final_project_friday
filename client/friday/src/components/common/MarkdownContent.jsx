import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MarkdownContent = ({ children }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      h1: ({ children: content }) => (
        <h1 className="mb-3 mt-5 text-2xl font-bold first:mt-0">{content}</h1>
      ),
      h2: ({ children: content }) => (
        <h2 className="mb-2 mt-5 text-xl font-bold first:mt-0">{content}</h2>
      ),
      h3: ({ children: content }) => (
        <h3 className="mb-2 mt-4 text-lg font-bold first:mt-0">{content}</h3>
      ),
      h4: ({ children: content }) => (
        <h4 className="mb-2 mt-4 font-bold first:mt-0">{content}</h4>
      ),
      p: ({ children: content }) => (
        <p className="mb-3 last:mb-0">{content}</p>
      ),
      ul: ({ children: content }) => (
        <ul className="mb-3 list-disc space-y-1 pl-6 last:mb-0">{content}</ul>
      ),
      ol: ({ children: content }) => (
        <ol className="mb-3 list-decimal space-y-1 pl-6 last:mb-0">
          {content}
        </ol>
      ),
      blockquote: ({ children: content }) => (
        <blockquote className="my-4 border-l-4 border-orange-300 pl-4 text-slate-600">
          {content}
        </blockquote>
      ),
      a: ({ children: content, ...props }) => (
        <a
          {...props}
          className="font-medium text-orange-700 underline underline-offset-2 hover:text-orange-800"
          target="_blank"
          rel="noreferrer"
        >
          {content}
        </a>
      ),
      code: ({ children: content, className }) => (
        <code
          className={`${className ?? ""} rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[0.9em]`}
        >
          {content}
        </code>
      ),
      pre: ({ children: content }) => (
        <pre className="my-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm text-slate-100">
          {content}
        </pre>
      ),
      table: ({ children: content }) => (
        <div className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            {content}
          </table>
        </div>
      ),
      th: ({ children: content }) => (
        <th className="border border-slate-300 bg-slate-100 px-3 py-2 font-semibold">
          {content}
        </th>
      ),
      td: ({ children: content }) => (
        <td className="border border-slate-200 px-3 py-2">{content}</td>
      ),
    }}
  >
    {children}
  </ReactMarkdown>
);

export default MarkdownContent;
