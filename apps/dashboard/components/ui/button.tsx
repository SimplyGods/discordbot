import { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={clsx("rounded-lg bg-accent px-4 py-2 text-white hover:opacity-90", props.className)} />;
}
