import katex from "katex";
export default function MathFormula({ latex }: { latex: string }) {
  return <span className="math-text" dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { trust: false, throwOnError: false }) }} />;
}
