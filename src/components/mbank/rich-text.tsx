import { Fragment } from "react";

/** Texto simples com **negrito** e quebras de linha. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) =>
        line === "" ? (
          <span key={i} className="block h-2" />
        ) : (
          <span key={i} className="block">
            {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <Fragment key={j}>{part}</Fragment>
              ),
            )}
          </span>
        ),
      )}
    </>
  );
}
