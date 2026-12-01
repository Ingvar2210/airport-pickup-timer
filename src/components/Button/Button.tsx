import Link from "next/link";
import styles from "./Button.module.css";

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Figma "Variant": Primary / Secondary / Ghost */
  variant?: "primary" | "secondary" | "ghost";
  /** Figma "Icon" (instance swap). Shown after the label. Decorative only. */
  icon?: React.ReactNode;
  /** Stretch to the full width of the container (mobile layouts). */
  fullWidth?: boolean;
  /** Figma "Label" */
  children: React.ReactNode;
  /** Pass a URL to render a link that looks like a button. */
  href?: string;
  target?: string;
};

/**
 * Figma "Button". Renders a <button>, or a link when you pass `href`, so
 * navigation stays a real link and actions stay buttons.
 */
export function Button({
  variant = "primary",
  icon,
  fullWidth,
  children,
  href,
  target,
  ...buttonProps
}: ButtonProps) {
  const className = [styles.button, styles[variant], fullWidth ? styles.fullWidth : ""].join(" ");
  const content = (
    <>
      {children}
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link className={className} href={href} target={target}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" {...buttonProps} className={className}>
      {content}
    </button>
  );
}
