import React from "react";

type Props = React.PropsWithChildren<{ className?: string }>;

export function Container({ children, className = "" }: Props) {
  const cls = ["sf-container", className].filter(Boolean).join(" ");
  return <div className={cls}>{children}</div>;
}


