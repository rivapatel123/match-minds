import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/40 backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const base =
    "w-full rounded-xl px-5 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";
  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-lg shadow-fuchsia-500/30 hover:brightness-110 active:brightness-95"
      : "bg-white/5 text-white/80 border border-white/15 hover:bg-white/10";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-base text-white placeholder-white/30 outline-none focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-400/20 ${props.className ?? ""}`}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1.5 block text-sm font-medium text-white/60">{children}</label>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="mt-2 text-sm text-rose-300">{children}</p>;
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      {children}
    </main>
  );
}

export function Logo({ size = "lg" }: { size?: "lg" | "md" }) {
  return (
    <h1
      className={`font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-300 via-violet-200 to-indigo-300 ${
        size === "lg" ? "text-5xl mb-2" : "text-2xl"
      }`}
    >
      Match Minds
    </h1>
  );
}
