import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "default";
};

export function Button({ variant = "default", className = "", ...props }: ButtonProps) {
  const cls = [
    "sf-button",
    variant === "primary" ? "sf-button--primary" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return <button className={cls} {...props} />;
}


